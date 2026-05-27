import { NextResponse } from 'next/server';
import { generateToken, storeToken } from '@/lib/auth-tokens';
import {
  checkLoginRateLimit,
  recordLoginFailure,
  resetLoginFailures,
  logSecurityEvent,
  getClientIP,
} from '@/lib/rate-limiter';

export async function POST(request: Request) {
  const ip = getClientIP(request);

  try {
    // Check if IP is locked out
    const lockCheck = checkLoginRateLimit(ip);
    if (!lockCheck.allowed) {
      logSecurityEvent('LOGIN_LOCKOUT', ip, `Still locked for ${lockCheck.lockedFor}s`);
      return NextResponse.json(
        { error: `登录已被锁定，请 ${lockCheck.lockedFor} 秒后再试` },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { password } = body;

    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminPassword) {
      return NextResponse.json(
        { error: '服务器未配置管理员密码' },
        { status: 500 }
      );
    }

    if (password !== adminPassword) {
      recordLoginFailure(ip);
      logSecurityEvent('LOGIN_FAILURE', ip, 'Wrong password');
      return NextResponse.json(
        { error: '密码错误' },
        { status: 401 }
      );
    }

    // Success - reset failure counter and generate token
    resetLoginFailures(ip);
    const token = generateToken();
    storeToken(token);

    return NextResponse.json({ token });
  } catch (err) {
    return NextResponse.json(
      { error: '请求格式错误' },
      { status: 400 }
    );
  }
}

// Only accept POST - reject other methods
export async function GET() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}
