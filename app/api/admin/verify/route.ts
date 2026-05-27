import { NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth-tokens';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { token } = body;

    if (!token) {
      return NextResponse.json(
        { valid: false, error: '未提供 token' },
        { status: 401 }
      );
    }

    const isValid = verifyToken(token);

    if (!isValid) {
      return NextResponse.json(
        { valid: false, error: 'token 无效或已过期' },
        { status: 401 }
      );
    }

    return NextResponse.json({ valid: true });
  } catch (err) {
    return NextResponse.json(
      { valid: false, error: '请求格式错误' },
      { status: 400 }
    );
  }
}
