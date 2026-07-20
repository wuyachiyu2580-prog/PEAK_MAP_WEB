import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { checkLikeRateLimit, getClientIP } from '@/lib/rate-limiter';
import { createServerSupabase, hasServiceRoleKey } from '@/lib/supabase-server';
import { getUserFromRequest } from '@/lib/user-auth';

function getGuestId(request: NextRequest) {
  return request.cookies.get('peak_guest_id')?.value || crypto.randomUUID();
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const ip = getClientIP(request);
  const rateCheck = checkLikeRateLimit(ip);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: '点赞操作过于频繁，请稍后再试', resetIn: rateCheck.resetIn },
      { status: 429 },
    );
  }

  if (!hasServiceRoleKey()) {
    return NextResponse.json(
      { error: '点赞服务尚未完成服务端配置' },
      { status: 503 },
    );
  }

  try {
    const user = await getUserFromRequest(request);
    const guestId = getGuestId(request);
    const supabase = createServerSupabase();

    const { data: map, error: mapError } = await supabase
      .from('maps')
      .select('id')
      .eq('id', params.id)
      .single();
    if (mapError || !map) return NextResponse.json({ error: '地图不存在' }, { status: 404 });

    let existingQuery = supabase
      .from('map_likes')
      .select('id')
      .eq('map_id', params.id);
    existingQuery = user
      ? existingQuery.eq('user_id', user.id)
      : existingQuery.eq('guest_id', guestId);

    const { data: existing } = await existingQuery.maybeSingle();
    let liked: boolean;
    if (existing) {
      await supabase.from('map_likes').delete().eq('id', existing.id);
      liked = false;
    } else {
      const { error: insertError } = await supabase.from('map_likes').insert({
        map_id: params.id,
        user_id: user?.id || null,
        guest_id: user ? null : guestId,
      });
      if (insertError) {
        if (insertError.code === '23505') {
          return NextResponse.json({ error: '你已经点过赞了' }, { status: 409 });
        }
        throw insertError;
      }
      liked = true;
    }

    const { count: likeCount, error: countError } = await supabase
      .from('map_likes')
      .select('id', { count: 'exact', head: true })
      .eq('map_id', params.id);
    if (countError) throw countError;
    const nextLikes = likeCount || 0;

    const response = NextResponse.json({ success: true, liked, likes: nextLikes });
    if (!user && !request.cookies.get('peak_guest_id')) {
      response.cookies.set('peak_guest_id', guestId, {
        httpOnly: true,
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 365,
        path: '/',
      });
    }
    return response;
  } catch (error: any) {
    console.error('Like toggle failed:', error);
    if (error?.code === 'PGRST205' || error?.code === 'PGRST204' || /map_likes|likes/i.test(error?.message || '')) {
      return NextResponse.json(
        { error: '点赞功能尚未完成数据库迁移' },
        { status: 503 },
      );
    }
    return NextResponse.json({ error: '点赞失败，请稍后重试' }, { status: 500 });
  }
}
