import { NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth-tokens';
import { logSecurityEvent, getClientIP } from '@/lib/rate-limiter';
import { generateSafeStoragePath, validateImageFile, validateJsonFile, validateMapMetadata } from '@/lib/security';
import { deleteFromR2, getR2KeyFromUrl, getR2PublicUrl, uploadToR2 } from '@/lib/r2';
import { createServerSupabase } from '@/lib/supabase-server';

const getSupabase = () => createServerSupabase();

// Helper: verify admin token from Authorization header
function authenticateAdmin(request: Request, ip: string): boolean {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    logSecurityEvent('TOKEN_INVALID', ip, 'Missing or malformed Authorization header');
    return false;
  }
  const token = authHeader.slice(7);
  if (!verifyToken(token)) {
    logSecurityEvent('TOKEN_INVALID', ip, 'Invalid or expired token');
    return false;
  }
  return true;
}

// PUT /api/admin/maps - Update a map
export async function PUT(request: Request) {
  const ip = getClientIP(request);

  if (!authenticateAdmin(request, ip)) {
    return NextResponse.json({ error: '未授权' }, { status: 401 });
  }

  const uploadedKeys: string[] = [];
  try {
    const contentType = request.headers.get('content-type') || '';
    let id: string;
    let name: string;
    let author: string;
    let mod_version: string;
    let description: string;
    let jsonFile: File | null = null;
    let imageFile: File | null = null;
    let removeImage = false;

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      id = String(formData.get('id') || '');
      name = String(formData.get('name') || '');
      author = String(formData.get('author') || '');
      mod_version = String(formData.get('mod_version') || '');
      description = String(formData.get('description') || '');
      jsonFile = formData.get('json_file') instanceof File ? formData.get('json_file') as File : null;
      imageFile = formData.get('image_file') instanceof File ? formData.get('image_file') as File : null;
      removeImage = formData.get('remove_image') === 'true';
    } else {
      const body = await request.json();
      ({ id, name, author, mod_version, description = '' } = body);
    }

    if (!id) {
      return NextResponse.json({ error: '缺少地图ID' }, { status: 400 });
    }

    // Validate metadata for XSS
    const validation = validateMapMetadata({ name, author, description, mod_version });
    if (!validation.valid) {
      logSecurityEvent('XSS_BLOCKED', ip, validation.error);
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const { data: currentMap, error: currentMapError } = await getSupabase()
      .from('maps')
      .select('json_file_url, image_url')
      .eq('id', id)
      .single();
    if (currentMapError || !currentMap) {
      return NextResponse.json({ error: '地图不存在' }, { status: 404 });
    }

    let nextJsonUrl = currentMap.json_file_url;
    let nextImageUrl = currentMap.image_url || '';
    if (jsonFile && jsonFile.size > 0) {
      const fileValidation = validateJsonFile(jsonFile.name, jsonFile.type, jsonFile.size);
      if (!fileValidation.valid) return NextResponse.json({ error: fileValidation.error }, { status: 400 });
      const key = generateSafeStoragePath(jsonFile.name, 'maps');
      await uploadToR2(key, Buffer.from(await jsonFile.arrayBuffer()), 'application/json');
      uploadedKeys.push(key);
      nextJsonUrl = getR2PublicUrl(key);
    }
    if (imageFile && imageFile.size > 0) {
      const fileValidation = validateImageFile(imageFile.name, imageFile.type, imageFile.size);
      if (!fileValidation.valid) return NextResponse.json({ error: fileValidation.error }, { status: 400 });
      const key = generateSafeStoragePath(imageFile.name, 'images');
      await uploadToR2(key, Buffer.from(await imageFile.arrayBuffer()), imageFile.type);
      uploadedKeys.push(key);
      nextImageUrl = getR2PublicUrl(key);
    } else if (removeImage) {
      nextImageUrl = '';
    }

    const { error } = await getSupabase()
      .from('maps')
      .update({
        name: name.trim(),
        author: author.trim(),
        mod_version: mod_version.trim(),
        description: (description || '').trim(),
        json_file_url: nextJsonUrl,
        image_url: nextImageUrl,
      })
      .eq('id', id);

    if (error) throw error;

    if (nextJsonUrl !== currentMap.json_file_url && currentMap.json_file_url.startsWith('/api/r2/')) {
      const oldJsonKey = getR2KeyFromUrl(currentMap.json_file_url);
      if (oldJsonKey) {
        try { await deleteFromR2(oldJsonKey); } catch (cleanupError) { console.error('Old JSON cleanup failed:', cleanupError); }
      }
    }
    if (nextImageUrl !== currentMap.image_url && currentMap.image_url?.startsWith('/api/r2/')) {
      const oldImageKey = getR2KeyFromUrl(currentMap.image_url);
      if (oldImageKey) {
        try { await deleteFromR2(oldImageKey); } catch (cleanupError) { console.error('Old image cleanup failed:', cleanupError); }
      }
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    await Promise.all(uploadedKeys.map(async (key) => {
      try { await deleteFromR2(key); } catch (cleanupError) { console.error('New file cleanup failed:', cleanupError); }
    }));
    console.error('Update map error:', err);
    return NextResponse.json({ error: err.message || '更新失败' }, { status: 500 });
  }
}

// DELETE /api/admin/maps - Delete a map (DB record + R2 files)
export async function DELETE(request: Request) {
  const ip = getClientIP(request);

  if (!authenticateAdmin(request, ip)) {
    return NextResponse.json({ error: '未授权' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: '缺少地图ID' }, { status: 400 });
    }

    // 1. Fetch the map record to get file URLs before deleting
    const { data: mapData, error: fetchError } = await getSupabase()
      .from('maps')
      .select('json_file_url, image_url')
      .eq('id', id)
      .single();

    if (fetchError || !mapData) {
      return NextResponse.json({ error: '地图不存在' }, { status: 404 });
    }

    // 2. Delete files from R2 (extract key from proxy URL format /api/r2/{key})
    const deleteR2File = async (url: string) => {
      if (!url) return;
      const key = getR2KeyFromUrl(url);
      if (key) {
        try {
          await deleteFromR2(key);
        } catch (err) {
          // Log but don't block deletion if R2 cleanup fails
          console.error(`R2 delete failed for key "${key}":`, err);
        }
      }
    };

    await Promise.all([
      deleteR2File(mapData.json_file_url),
      deleteR2File(mapData.image_url),
    ]);

    // 3. Delete database record
    const { error } = await getSupabase()
      .from('maps')
      .delete()
      .eq('id', id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('Delete map error:', err);
    return NextResponse.json({ error: err.message || '删除失败' }, { status: 500 });
  }
}

// Reject GET for write operations
export async function GET() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}
