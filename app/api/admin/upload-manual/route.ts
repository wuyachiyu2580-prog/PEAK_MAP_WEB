import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { verifyToken } from '@/lib/auth-tokens';
import { logSecurityEvent, getClientIP } from '@/lib/rate-limiter';
import { uploadToR2, getR2PublicUrl } from '@/lib/r2';
import { generateSafeStoragePath } from '@/lib/security';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

// HTML 手册大小上限（30MB，原文件 6.6MB，留有余量）
const MAX_MANUAL_SIZE = 30 * 1024 * 1024;

// 浏览器/系统对 .html 的 MIME 不一致，几种都放行
const ALLOWED_HTML_MIMES = [
  'text/html',
  'application/xhtml+xml',
  'application/octet-stream', // 部分系统不识别 html 时会用这个
  'text/plain',
];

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

// POST /api/admin/upload-manual - 上传新的 PEAK 地图参数手册 HTML
export async function POST(request: Request) {
  const ip = getClientIP(request);
  if (!authenticateAdmin(request, ip)) {
    return NextResponse.json({ error: '未授权' }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: '缺少 HTML 文件' }, { status: 400 });
    }

    // 1. 大小校验
    if (file.size > MAX_MANUAL_SIZE) {
      return NextResponse.json(
        { error: `HTML 文件不能超过 ${MAX_MANUAL_SIZE / 1024 / 1024}MB` },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json({ error: '文件为空' }, { status: 400 });
    }

    // 2. 扩展名校验
    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith('.html') && !lowerName.endsWith('.htm')) {
      return NextResponse.json(
        { error: '文件扩展名必须为 .html 或 .htm' },
        { status: 400 }
      );
    }

    // 3. MIME 校验（宽松，因 HTML 文件 MIME 不一致）
    if (file.type && !ALLOWED_HTML_MIMES.includes(file.type)) {
      logSecurityEvent('FILE_TYPE_REJECTED', ip, `Manual MIME: ${file.type}`);
      return NextResponse.json(
        { error: `不允许的 MIME 类型: ${file.type}` },
        { status: 400 }
      );
    }

    // 4. 内容头校验：必须以 HTML 标识开头（防止伪装文件）
    const buffer = Buffer.from(await file.arrayBuffer());
    const head = buffer.slice(0, 512).toString('utf-8').toLowerCase().trim();
    const looksLikeHtml =
      head.startsWith('<!doctype html') ||
      head.startsWith('<html') ||
      head.includes('<html') ||
      head.startsWith('<!--');
    if (!looksLikeHtml) {
      logSecurityEvent('FILE_TYPE_REJECTED', ip, 'Manual content head invalid');
      return NextResponse.json(
        { error: '文件内容不像合法的 HTML' },
        { status: 400 }
      );
    }

    // 5. 上传到 R2，路径：manuals/<timestamp>-<random>.html
    const key = generateSafeStoragePath(file.name, 'manuals');
    try {
      await uploadToR2(key, buffer, 'text/html; charset=utf-8');
    } catch (err) {
      console.error('R2 upload failed:', err);
      return NextResponse.json({ error: '手册文件上传失败' }, { status: 500 });
    }

    const manualUrl = getR2PublicUrl(key);

    // 6. 更新 site_config
    const { error: dbError } = await supabase
      .from('site_config')
      .upsert(
        { key: 'peak_manual_url', value: manualUrl },
        { onConflict: 'key' }
      );

    if (dbError) {
      console.error('Update peak_manual_url failed:', dbError);
      return NextResponse.json(
        { error: '保存手册地址失败' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      url: manualUrl,
      size: file.size,
    });
  } catch (err: any) {
    console.error('Upload manual error:', err);
    return NextResponse.json(
      { error: err.message || '上传失败' },
      { status: 500 }
    );
  }
}

// 不允许 GET
export async function GET() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}
