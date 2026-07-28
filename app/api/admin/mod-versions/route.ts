import { NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth-tokens';
import { logSecurityEvent, getClientIP } from '@/lib/rate-limiter';
import { containsMaliciousContent } from '@/lib/security';
import { createServerSupabase, hasServiceRoleKey } from '@/lib/supabase-server';

function authenticateAdmin(request: Request, ip: string): boolean {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    logSecurityEvent('TOKEN_INVALID', ip, 'Missing auth header');
    return false;
  }
  const token = authHeader.slice(7);
  if (!verifyToken(token)) {
    logSecurityEvent('TOKEN_INVALID', ip, 'Invalid or expired token');
    return false;
  }
  return true;
}

// POST /api/admin/mod-versions - Create a new version
export async function POST(request: Request) {
  const ip = getClientIP(request);
  if (!authenticateAdmin(request, ip)) {
    return NextResponse.json({ error: '未授权' }, { status: 401 });
  }
  if (!hasServiceRoleKey()) {
    return NextResponse.json({ error: 'MOD 版本管理需要配置服务端 Supabase key' }, { status: 503 });
  }

  try {
    const { version_name } = await request.json();
    if (!version_name || typeof version_name !== 'string' || version_name.trim().length === 0) {
      return NextResponse.json({ error: '版本名称不能为空' }, { status: 400 });
    }
    if (containsMaliciousContent(version_name)) {
      logSecurityEvent('XSS_BLOCKED', ip, `mod_version: ${version_name}`);
      return NextResponse.json({ error: '版本名称包含不允许的内容' }, { status: 400 });
    }

    const { data, error } = await createServerSupabase()
      .from('mod_versions')
      .insert({ version_name: version_name.trim() })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json({ error: '该版本已存在' }, { status: 409 });
      }
      throw error;
    }

    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || '创建失败' }, { status: 500 });
  }
}

// DELETE /api/admin/mod-versions - Delete a version
export async function DELETE(request: Request) {
  const ip = getClientIP(request);
  if (!authenticateAdmin(request, ip)) {
    return NextResponse.json({ error: '未授权' }, { status: 401 });
  }
  if (!hasServiceRoleKey()) {
    return NextResponse.json({ error: 'MOD 版本管理需要配置服务端 Supabase key' }, { status: 503 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: '缺少版本ID' }, { status: 400 });
    }

    const { error } = await createServerSupabase()
      .from('mod_versions')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || '删除失败' }, { status: 500 });
  }
}

// PUT /api/admin/mod-versions - Update a version
export async function PUT(request: Request) {
  const ip = getClientIP(request);
  if (!authenticateAdmin(request, ip)) {
    return NextResponse.json({ error: '未授权' }, { status: 401 });
  }
  if (!hasServiceRoleKey()) {
    return NextResponse.json({ error: 'MOD 版本管理需要配置服务端 Supabase key' }, { status: 503 });
  }

  try {
    const { id, version_name } = await request.json();
    if (!id || !version_name) {
      return NextResponse.json({ error: '缺少必填字段' }, { status: 400 });
    }
    if (containsMaliciousContent(version_name)) {
      logSecurityEvent('XSS_BLOCKED', ip, `mod_version update: ${version_name}`);
      return NextResponse.json({ error: '版本名称包含不允许的内容' }, { status: 400 });
    }

    const { error } = await createServerSupabase()
      .from('mod_versions')
      .update({ version_name: version_name.trim() })
      .eq('id', id);

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || '更新失败' }, { status: 500 });
  }
}
