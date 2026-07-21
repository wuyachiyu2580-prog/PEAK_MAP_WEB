import { NextResponse } from 'next/server';
import { getOrigin, makeAbsoluteUrl } from '@/lib/api-utils';
import { createServerSupabase } from '@/lib/supabase-server';
import { getUserFromRequest } from '@/lib/user-auth';

export async function GET(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ success: false, error: '请先登录' }, { status: 401 });
  }

  try {
    const origin = getOrigin(request);
    const supabase = createServerSupabase(request);
    const { data, error } = await supabase
      .from('maps')
      .select('*')
      .eq('owner_id', user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;

    const list = (data || []).map((m) => ({
      id: m.id,
      name: m.name,
      author: m.author,
      mod_version: m.mod_version,
      description: m.description || '',
      downloads: m.downloads ?? 0,
      likes: m.likes ?? 0,
      created_at: m.created_at,
      updated_at: m.updated_at || m.created_at,
      revision: m.revision ?? 1,
      image_url: makeAbsoluteUrl(m.image_url || '', origin),
      thumbnail_url: makeAbsoluteUrl(m.image_url || '', origin),
      json_file_url: makeAbsoluteUrl(m.json_file_url || '', origin),
      download_url: `${origin}/api/download/${m.id}`,
      liked_by_me: false,
    }));

    return NextResponse.json({ success: true, data: list });
  } catch (error: any) {
    console.error('[api/account/maps] Failed:', error);
    return NextResponse.json(
      { success: false, error: error?.message || '获取我的地图失败' },
      { status: 500 },
    );
  }
}
