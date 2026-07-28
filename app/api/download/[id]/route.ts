import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { checkDownloadRateLimit, logSecurityEvent, getClientIP } from '@/lib/rate-limiter';
import { getFromR2 } from '@/lib/r2';
import { pinyin } from 'pinyin-pro';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const ip = getClientIP(request);

  // Rate limit check
  const rateCheck = checkDownloadRateLimit(ip);
  if (!rateCheck.allowed) {
    logSecurityEvent('DOWNLOAD_RATE_LIMIT', ip, `Reset in ${rateCheck.resetIn}s`);
    return NextResponse.json(
      { error: '下载太频繁，请稍后再试', resetIn: rateCheck.resetIn },
      { status: 429 }
    );
  }

  const mapId = params.id;
  if (!mapId) {
    return NextResponse.json({ error: '缺少地图ID' }, { status: 400 });
  }

  try {
    // Fetch map info from database
    const { data: mapData, error: dbError } = await supabase
      .from('maps')
      .select('id, name, json_file_url')
      .eq('id', mapId)
      .single();

    if (dbError || !mapData) {
      return NextResponse.json({ error: '地图不存在' }, { status: 404 });
    }

    // Extract R2 key from the stored URL (format: /api/r2/{key})
    const r2Key = mapData.json_file_url.replace(/^\/api\/r2\//, '');

    // Fetch file directly from R2 using credentials
    const { buffer } = await getFromR2(r2Key);

    // Only count a download after the file was successfully retrieved.
    const { error: countError } = await supabase.rpc('increment_downloads', { map_id: mapId });
    if (countError) {
      console.error('Failed to increment download count:', {
        mapId,
        code: countError.code,
        message: countError.message,
      });
      return NextResponse.json({ error: 'Failed to update download count' }, { status: 500 });
    }

    // Build download filename: if Chinese, append _pinyin
    let fileName = mapData.name;
    if (/[\u4e00-\u9fa5]/.test(fileName)) {
      try {
        const py = pinyin(fileName, { toneType: 'none', type: 'array' })
          .join('')
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '');
        if (py) {
          fileName = `${fileName}_${py}`;
        }
      } catch {
        // fallback: use original name
      }
    }
    fileName = `${fileName}.json`;

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
        'Content-Length': buffer.byteLength.toString(),
        'Cache-Control': 'no-store',
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: '下载失败' }, { status: 500 });
  }
}
