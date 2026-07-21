import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import {
  checkLoginRateLimit,
  getClientIP,
  recordLoginFailure,
  resetLoginFailures,
} from '@/lib/rate-limiter';

function createAuthClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}

export async function POST(request: Request) {
  const ip = getClientIP(request);
  const rateCheck = checkLoginRateLimit(ip);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { success: false, error: '登录失败次数过多，请稍后再试', lockedFor: rateCheck.lockedFor },
      { status: 429 },
    );
  }

  try {
    const body = await request.json();
    const email = String(body?.email || '').trim();
    const password = String(body?.password || '');
    if (!email || !password) {
      return NextResponse.json({ success: false, error: '请输入邮箱和密码' }, { status: 400 });
    }

    const { data, error } = await createAuthClient().auth.signInWithPassword({ email, password });
    if (error || !data.session || !data.user) {
      recordLoginFailure(ip);
      return NextResponse.json(
        { success: false, error: error?.message || '登录失败' },
        { status: 401 },
      );
    }

    resetLoginFailures(ip);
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
    recordLoginFailure(ip);
    return NextResponse.json(
      { success: false, error: error?.message || '登录失败' },
      { status: 500 },
    );
  }
}
