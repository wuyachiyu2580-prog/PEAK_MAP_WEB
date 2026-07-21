import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

function createAuthClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const refreshToken = String(body?.refresh_token || '').trim();
    if (!refreshToken) {
      return NextResponse.json({ success: false, error: '缺少刷新令牌' }, { status: 400 });
    }

    const { data, error } = await createAuthClient().auth.refreshSession({
      refresh_token: refreshToken,
    });
    if (error || !data.session || !data.user) {
      return NextResponse.json(
        { success: false, error: error?.message || '登录状态已过期' },
        { status: 401 },
      );
    }

    return NextResponse.json({
      success: true,
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      expires_at: data.session.expires_at || 0,
      expires_in: data.session.expires_in || 0,
      user: {
        id: data.user.id,
        email: data.user.email || '',
        nickname: String(data.user.user_metadata?.nickname || ''),
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || '刷新登录状态失败' },
      { status: 500 },
    );
  }
}
