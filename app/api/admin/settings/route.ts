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

// PUT /api/admin/settings - Update site config
export async function PUT(request: Request) {
  const ip = getClientIP(request);
  if (!authenticateAdmin(request, ip)) {
    return NextResponse.json({ error: '未授权' }, { status: 401 });
  }
  if (!hasServiceRoleKey()) {
    return NextResponse.json({ error: '网站设置需要配置服务端 Supabase key' }, { status: 503 });
  }

  try {
    const { key, value } = await request.json();
    if (!key || typeof key !== 'string') {
      return NextResponse.json({ error: '缺少配置键' }, { status: 400 });
    }
    if (containsMaliciousContent(value || '')) {
      logSecurityEvent('XSS_BLOCKED', ip, `settings: ${key}=${value}`);
      return NextResponse.json({ error: '配置值包含不允许的内容' }, { status: 400 });
    }

    const { error } = await createServerSupabase()
      .from('site_config')
      .upsert({ key, value: (value || '').trim() }, { onConflict: 'key' });

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || '更新失败' }, { status: 500 });
  }
}

// POST /api/admin/settings - Batch update settings
export async function POST(request: Request) {
  const ip = getClientIP(request);
  if (!authenticateAdmin(request, ip)) {
    return NextResponse.json({ error: '未授权' }, { status: 401 });
  }
  if (!hasServiceRoleKey()) {
    return NextResponse.json({ error: '网站设置需要配置服务端 Supabase key' }, { status: 503 });
  }

  try {
    const { settings } = await request.json();
    if (!settings || !Array.isArray(settings)) {
      return NextResponse.json({ error: '无效的配置数据' }, { status: 400 });
    }

    // Validate all values
    for (const item of settings) {
      if (containsMaliciousContent(item.value || '')) {
        logSecurityEvent('XSS_BLOCKED', ip, `settings batch: ${item.key}`);
        return NextResponse.json({ error: `配置项 ${item.key} 包含不允许的内容` }, { status: 400 });
      }
    }

    // Upsert all settings
    for (const item of settings) {
      const { error } = await createServerSupabase()
        .from('site_config')
        .upsert({ key: item.key, value: (item.value || '').trim() }, { onConflict: 'key' });
      if (error) throw error;
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || '更新失败' }, { status: 500 });
  }
}

// Reject GET for write operations
export async function GET() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}
