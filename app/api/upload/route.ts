import { NextResponse } from 'next/server';
import { checkUploadRateLimit, logSecurityEvent, getClientIP } from '@/lib/rate-limiter';
import {
  validateJsonFile,
  validateImageFile,
  validateMapMetadata,
  generateSafeStoragePath,
} from '@/lib/security';
import { deleteFromR2, uploadToR2, getR2PublicUrl } from '@/lib/r2';
import { pinyin } from 'pinyin-pro';
import { createServerSupabase } from '@/lib/supabase-server';
import { getUserFromRequest } from '@/lib/user-auth';

const getSupabase = (request?: Request) => createServerSupabase(request);

// Helper: check if string contains Chinese characters
function containsChinese(str: string): boolean {
  return /[\u4e00-\u9fa5]/.test(str);
}

// Helper: convert Chinese name to lowercase pinyin (no spaces, no tones)
function toPinyinSuffix(name: string): string {
  if (!containsChinese(name)) return '';
  try {
    const py = pinyin(name, { toneType: 'none', type: 'array' })
      .join('')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
    return py.slice(0, 40);
  } catch {
    return '';
  }
}

// Helper: fetch upload limits from site_config
async function getUploadLimits() {
  const defaults = {
    max_json_size_mb: 2,
    max_image_size_mb: 1,
    upload_rate_limit: 5,
    upload_rate_window_seconds: 60,
  };

  try {
    const { data } = await getSupabase()
      .from('site_config')
      .select('key, value')
      .in('key', Object.keys(defaults));

    if (data && data.length > 0) {
      const config = { ...defaults };
      data.forEach((item: { key: string; value: string }) => {
        const num = parseFloat(item.value);
        if (!isNaN(num) && num > 0) {
          (config as any)[item.key] = num;
        }
      });
      return config;
    }
  } catch (err) {
    console.error('Failed to fetch upload limits:', err);
  }
  return defaults;
}

export async function POST(request: Request) {
  const ip = getClientIP(request);
  const uploadedKeys: string[] = [];

  // 1. Rate limit check
  const rateCheck = checkUploadRateLimit(ip);
  if (!rateCheck.allowed) {
    logSecurityEvent('UPLOAD_RATE_LIMIT', ip, `Reset in ${rateCheck.resetIn}s`);
    return NextResponse.json(
      { error: '操作太频繁，请稍后再试', resetIn: rateCheck.resetIn },
      { status: 429 }
    );
  }

  try {
    const formData = await request.formData();
    const user = await getUserFromRequest(request);

    // Fetch configurable limits from DB
    const limits = await getUploadLimits();

    // 2. Extract metadata
    const name = formData.get('name') as string;
    const author = formData.get('author') as string;
    const modVersion = formData.get('mod_version') as string;
    const description = (formData.get('description') as string) || '';
    const jsonFile = formData.get('json_file') as File | null;
    const imageFile = formData.get('image_file') as File | null;

    // 3. Validate metadata (XSS protection)
    const metaValidation = validateMapMetadata({
      name,
      author,
      description,
      mod_version: modVersion,
    });
    if (!metaValidation.valid) {
      logSecurityEvent('XSS_BLOCKED', ip, metaValidation.error);
      return NextResponse.json({ error: metaValidation.error }, { status: 400 });
    }

    // 4. Validate JSON file (with configurable size limit)
    if (!jsonFile) {
      return NextResponse.json({ error: '缺少JSON地图文件' }, { status: 400 });
    }

    const maxJsonSize = limits.max_json_size_mb * 1024 * 1024;
    if (jsonFile.size > maxJsonSize) {
      return NextResponse.json(
        { error: `JSON文件不能超过${limits.max_json_size_mb}MB` },
        { status: 400 }
      );
    }

    const jsonValidation = validateJsonFile(
      jsonFile.name,
      jsonFile.type,
      jsonFile.size
    );
    if (!jsonValidation.valid) {
      logSecurityEvent('FILE_TYPE_REJECTED', ip, `JSON: ${jsonValidation.error}`);
      return NextResponse.json({ error: jsonValidation.error }, { status: 400 });
    }

    // 5. Validate image file (with configurable size limit)
    if (imageFile && imageFile.size > 0) {
      const maxImageSize = limits.max_image_size_mb * 1024 * 1024;
      if (imageFile.size > maxImageSize) {
        return NextResponse.json(
          { error: `图片文件不能超过${limits.max_image_size_mb}MB` },
          { status: 400 }
        );
      }

      const imageValidation = validateImageFile(
        imageFile.name,
        imageFile.type,
        imageFile.size
      );
      if (!imageValidation.valid) {
        logSecurityEvent('FILE_TYPE_REJECTED', ip, `Image: ${imageValidation.error}`);
        return NextResponse.json({ error: imageValidation.error }, { status: 400 });
      }
    }

    // 6. Generate pinyin suffix for Chinese map names
    const pinyinSuffix = toPinyinSuffix(name);

    // 7. Upload JSON file to Cloudflare R2
    const jsonKey = generateSafeStoragePath(jsonFile.name, 'maps', pinyinSuffix);
    const jsonBuffer = Buffer.from(await jsonFile.arrayBuffer());

    try {
      await uploadToR2(jsonKey, jsonBuffer, 'application/json');
      uploadedKeys.push(jsonKey);
    } catch (err) {
      return NextResponse.json({ error: '地图文件上传失败' }, { status: 500 });
    }

    const jsonFileUrl = getR2PublicUrl(jsonKey);

    // 8. Upload image file to R2 (if provided)
    let imageUrl = '';
    if (imageFile && imageFile.size > 0) {
      const imageKey = generateSafeStoragePath(imageFile.name, 'images');
      const imageBuffer = Buffer.from(await imageFile.arrayBuffer());

      try {
        await uploadToR2(imageKey, imageBuffer, imageFile.type);
        uploadedKeys.push(imageKey);
        imageUrl = getR2PublicUrl(imageKey);
      } catch {
        // Non-fatal - continue without image
      }
    }

    // 9. Insert metadata into database (Supabase)
    const database = getSupabase(request);
    const { error: ownershipColumnError } = await database
      .from('maps')
      .select('owner_id')
      .limit(1);
    const missingOwnershipColumn = ownershipColumnError
      && (ownershipColumnError.code === 'PGRST204'
        || ownershipColumnError.code === 'PGRST205'
        || /owner_id|column/i.test(ownershipColumnError.message || ''));
    if (ownershipColumnError && !missingOwnershipColumn) {
      throw ownershipColumnError;
    }
    const mapInsert: Record<string, string | null> = {
      name: name.trim(),
      author: author.trim(),
      mod_version: modVersion.trim(),
      description: description.trim(),
      json_file_url: jsonFileUrl,
      image_url: imageUrl,
    };
    if (!ownershipColumnError) {
      mapInsert.owner_id = user?.id || null;
    }

    const { error: dbError } = await database.from('maps').insert(mapInsert);

    if (dbError) {
      throw dbError;
    }

    return NextResponse.json({ success: true, message: '地图上传成功' });
  } catch (err: any) {
    await Promise.all(uploadedKeys.map(async (key) => {
      try {
        await deleteFromR2(key);
      } catch (cleanupError) {
        console.error('Failed to clean up uploaded file:', cleanupError);
      }
    }));
    return NextResponse.json(
      { error: err.message || '上传失败' },
      { status: 500 }
    );
  }
}

// Reject non-POST
export async function GET() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}
