import { NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth-tokens';
import { getClientIP, logSecurityEvent } from '@/lib/rate-limiter';
import { createServerSupabase, hasServiceRoleKey } from '@/lib/supabase-server';

function isAdminRequest(request: Request) {
  const header = request.headers.get('authorization');
  return Boolean(header?.startsWith('Bearer ') && verifyToken(header.slice(7).trim()));
}

export async function GET(request: Request) {
  const ip = getClientIP(request);
  if (!isAdminRequest(request)) {
    logSecurityEvent('TOKEN_INVALID', ip, 'Invalid admin token while listing users');
    return NextResponse.json({ error: '未授权' }, { status: 401 });
  }

  if (!hasServiceRoleKey()) {
    return NextResponse.json(
      { error: '账号列表需要配置服务端 Supabase key' },
      { status: 503 },
    );
  }

  try {
    const { data, error } = await createServerSupabase().auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });
    if (error) throw error;

    return NextResponse.json({
      users: data.users.map((user) => ({
        id: user.id,
        email: user.email || '',
        created_at: user.created_at,
      })),
    });
  } catch (error: any) {
    console.error('List account users failed:', error);
    return NextResponse.json({ error: '加载账号列表失败' }, { status: 500 });
  }
}
