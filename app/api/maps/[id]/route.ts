import { NextResponse } from 'next/server';
import { checkUploadRateLimit, getClientIP, logSecurityEvent } from '@/lib/rate-limiter';
import {
  deleteFromR2,
  getR2KeyFromUrl,
  getR2PublicUrl,
  uploadToR2,
} from '@/lib/r2';
import {
  generateSafeStoragePath,
  validateImageFile,
  validateJsonFile,
  validateMapMetadata,
} from '@/lib/security';
import { createServerSupabase } from '@/lib/supabase-server';
import { getUserFromRequest } from '@/lib/user-auth';

const MAX_JSON_SIZE = 2 * 1024 * 1024;
const MAX_IMAGE_SIZE = 1 * 1024 * 1024;

function getSupabase(request: Request) {
  return createServerSupabase(request);
}

function isStoredR2Url(url: string) {
  return url.startsWith('/api/r2/');
}

async function removeStoredFile(url: string) {
  if (!isStoredR2Url(url)) return;
  try {
    const key = getR2KeyFromUrl(url);
    if (!key) return;
    await deleteFromR2(key);
  } catch (error) {
    console.error('Failed to remove old map file:', error);
  }
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } },
) {
  const ip = getClientIP(request);
  const rateCheck = checkUploadRateLimit(ip);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: '操作过于频繁，请稍后再试', resetIn: rateCheck.resetIn },
      { status: 429 },
    );
  }

  const user = await getUserFromRequest(request);
  if (!user) return NextResponse.json({ error: '请先登录' }, { status: 401 });

  const uploadedFiles: string[] = [];
  try {
    const supabase = getSupabase(request);
    const { data: map, error: fetchError } = await supabase
      .from('maps')
      .select('*')
      .eq('id', params.id)
      .single();

    if (fetchError && fetchError.code !== 'PGRST116') {
      console.error('Failed to load map for update:', {
        id: params.id,
        code: fetchError.code,
        message: fetchError.message,
      });
      return NextResponse.json({ error: 'Failed to read map from Supabase' }, { status: 500 });
    }
    if (fetchError || !map) {
      return NextResponse.json({ error: '地图不存在' }, { status: 404 });
    }
    if (map.owner_id !== user.id) {
      return NextResponse.json({ error: '只能管理自己上传的地图' }, { status: 403 });
    }

    const formData = await request.formData();
    const name = formData.has('name') ? String(formData.get('name') || '') : map.name;
    const author = formData.has('author') ? String(formData.get('author') || '') : map.author;
    const modVersion = formData.has('mod_version') ? String(formData.get('mod_version') || '') : map.mod_version;
    const description = formData.has('description') ? String(formData.get('description') || '') : (map.description || '');
    const jsonFile = formData.get('json_file');
    const imageFile = formData.get('image_file');
    const removeImage = formData.get('remove_image') === 'true';

    const metadataValidation = validateMapMetadata({
      name,
      author,
      mod_version: modVersion,
      description,
    });
    if (!metadataValidation.valid) {
      return NextResponse.json({ error: metadataValidation.error }, { status: 400 });
    }

    let nextJsonUrl = map.json_file_url;
    let nextImageUrl = map.image_url || '';
    let uploadedJsonUrl = '';
    let uploadedImageUrl = '';

    if (jsonFile instanceof File && jsonFile.size > 0) {
      if (jsonFile.size > MAX_JSON_SIZE) {
        return NextResponse.json({ error: 'JSON文件不能超过2MB' }, { status: 400 });
      }
      const validation = validateJsonFile(jsonFile.name, jsonFile.type, jsonFile.size);
      if (!validation.valid) {
        return NextResponse.json({ error: validation.error }, { status: 400 });
      }

      const key = generateSafeStoragePath(jsonFile.name, 'maps');
      await uploadToR2(key, Buffer.from(await jsonFile.arrayBuffer()), 'application/json');
      uploadedJsonUrl = getR2PublicUrl(key);
      uploadedFiles.push(uploadedJsonUrl);
      nextJsonUrl = uploadedJsonUrl;
    }

    if (imageFile instanceof File && imageFile.size > 0) {
      if (imageFile.size > MAX_IMAGE_SIZE) {
        return NextResponse.json({ error: '图片文件不能超过1MB' }, { status: 400 });
      }
      const validation = validateImageFile(imageFile.name, imageFile.type, imageFile.size);
      if (!validation.valid) {
        return NextResponse.json({ error: validation.error }, { status: 400 });
      }

      const key = generateSafeStoragePath(imageFile.name, 'images');
      await uploadToR2(key, Buffer.from(await imageFile.arrayBuffer()), imageFile.type);
      uploadedImageUrl = getR2PublicUrl(key);
      uploadedFiles.push(uploadedImageUrl);
      nextImageUrl = uploadedImageUrl;
    } else if (removeImage) {
      nextImageUrl = '';
    }

    const { error: updateError } = await supabase
      .from('maps')
      .update({
        name: name.trim(),
        author: author.trim(),
        mod_version: modVersion.trim(),
        description: description.trim(),
        json_file_url: nextJsonUrl,
        image_url: nextImageUrl,
      })
      .eq('id', params.id)
      .eq('owner_id', user.id);

    if (updateError) {
      throw updateError;
    }

    if (uploadedJsonUrl && uploadedJsonUrl !== map.json_file_url) {
      await removeStoredFile(map.json_file_url);
    }
    if (uploadedImageUrl && uploadedImageUrl !== map.image_url) {
      await removeStoredFile(map.image_url || '');
    } else if (removeImage && map.image_url) {
      await removeStoredFile(map.image_url);
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    await Promise.all(uploadedFiles.map(removeStoredFile));
    logSecurityEvent('MAP_UPDATE_FAILED', ip, error?.message || 'Unknown error');
    return NextResponse.json({ error: '地图更新失败，请稍后重试' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } },
) {
  const user = await getUserFromRequest(request);
  if (!user) return NextResponse.json({ error: '请先登录' }, { status: 401 });

  try {
    const supabase = getSupabase(request);
    const { data: map, error: fetchError } = await supabase
      .from('maps')
      .select('id, owner_id, json_file_url, image_url')
      .eq('id', params.id)
      .single();

    if (fetchError && fetchError.code !== 'PGRST116') {
      console.error('Failed to load map for deletion:', {
        id: params.id,
        code: fetchError.code,
        message: fetchError.message,
      });
      return NextResponse.json({ error: 'Failed to read map from Supabase' }, { status: 500 });
    }
    if (fetchError || !map) return NextResponse.json({ error: '地图不存在' }, { status: 404 });
    if (map.owner_id !== user.id) {
      return NextResponse.json({ error: '只能管理自己上传的地图' }, { status: 403 });
    }

    const { error: deleteError } = await supabase
      .from('maps')
      .delete()
      .eq('id', params.id)
      .eq('owner_id', user.id);
    if (deleteError) throw deleteError;

    await Promise.all([
      removeStoredFile(map.json_file_url),
      removeStoredFile(map.image_url || ''),
    ]);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    logSecurityEvent('MAP_DELETE_FAILED', getClientIP(request), error?.message || 'Unknown error');
    return NextResponse.json({ error: '地图删除失败，请稍后重试' }, { status: 500 });
  }
}
