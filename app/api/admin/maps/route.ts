import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { verifyToken } from '@/lib/auth-tokens';
import { logSecurityEvent, getClientIP } from '@/lib/rate-limiter';
import { validateMapMetadata } from '@/lib/security';
import { deleteFromR2 } from '@/lib/r2';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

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

  try {
    const body = await request.json();
    const { id, name, author, mod_version, description } = body;

    if (!id) {
      return NextResponse.json({ error: '缺少地图ID' }, { status: 400 });
    }

    // Validate metadata for XSS
    const validation = validateMapMetadata({ name, author, description, mod_version });
    if (!validation.valid) {
      logSecurityEvent('XSS_BLOCKED', ip, validation.error);
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const { error } = await supabase
      .from('maps')
      .update({
        name: name.trim(),
        author: author.trim(),
        mod_version: mod_version.trim(),
        description: (description || '').trim(),
      })
      .eq('id', id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (err: any) {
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
    const { data: mapData, error: fetchError } = await supabase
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
      const key = url.replace(/^\/api\/r2\//, '');
      if (key && key !== url) {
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
    const { error } = await supabase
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
