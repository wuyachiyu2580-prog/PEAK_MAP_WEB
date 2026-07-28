import { supabase } from '@/lib/supabase';
import {
  getOrigin,
  makeAbsoluteUrl,
  parseIntParam,
  parseLang,
  parseSort,
  errorResponse,
  sanitizeSearchQuery,
  successResponse,
} from '@/lib/api-utils';
import { createServerSupabase, hasServiceRoleKey } from '@/lib/supabase-server';
import { getUserFromRequest } from '@/lib/user-auth';

/**
 * GET /api/maps
 *
 * 公开查询地图列表，供 BepInEx 插件 / UnityWebRequest 等客户端消费。
 *
 * 查询参数：
 *   page        - 页码，默认 1，最小 1
 *   page_size   - 每页数量，默认 12，最小 1，最大 50
 *   q           - 搜索关键词，可选；匹配 name / author / mod_version
 *   sort        - 排序，可选；newest（默认）| downloads
 *   mod_version - 按版本筛选，可选
 *   lang        - 语言，可选；zh（默认）| en，仅影响 error_message
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = getOrigin(request);
  const user = await getUserFromRequest(request);
  const guestId = request.headers
    .get('cookie')
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('peak_guest_id='))
    ?.slice('peak_guest_id='.length);

  // ── 解析参数 ──
  const page = parseIntParam(url.searchParams.get('page'), 1, 1, 999_999);
  const pageSize = parseIntParam(url.searchParams.get('page_size'), 12, 1, 50);
  const q = sanitizeSearchQuery(url.searchParams.get('q') || '');
  const sort = parseSort(url.searchParams.get('sort'));
  const modVersion = (url.searchParams.get('mod_version') || '').trim();
  const lang = parseLang(url.searchParams.get('lang'));

  // ── 构建查询 ──
  try {
    // 第一步：获取总数（用 head 模式，不取数据）
    let countQuery = supabase
      .from('maps')
      .select('id', { count: 'exact', head: true });

    if (q) {
      countQuery = countQuery.or(
        `name.ilike.%${q}%,author.ilike.%${q}%,mod_version.ilike.%${q}%`,
      );
    }
    if (modVersion) {
      countQuery = countQuery.eq('mod_version', modVersion);
    }

    const { count, error: countError } = await countQuery;
    if (countError) {
      console.error('[api/maps] Count query error:', countError);
      return errorResponse('FETCH_MAPS_FAILED', 'Failed to fetch maps', lang);
    }

    const total = count ?? 0;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const from = (page - 1) * pageSize;

    // 页码超出范围 → 返回空列表
    if (from >= total && total > 0) {
      return successResponse({
        success: true,
        data: [],
        pagination: {
          page,
          page_size: pageSize,
          total,
          total_pages: totalPages,
          has_next: false,
          has_prev: page > 1,
        },
      });
    }

    // 第二步：带分页取数据
    let dataQuery = supabase.from('maps').select('*');

    if (q) {
      dataQuery = dataQuery.or(
        `name.ilike.%${q}%,author.ilike.%${q}%,mod_version.ilike.%${q}%`,
      );
    }
    if (modVersion) {
      dataQuery = dataQuery.eq('mod_version', modVersion);
    }

    if (sort === 'downloads') {
      dataQuery = dataQuery.order('downloads', { ascending: false });
    } else {
      dataQuery = dataQuery.order('created_at', { ascending: false });
    }

    const to = from + pageSize - 1;
    dataQuery = dataQuery.range(from, to);

    const { data, error: dataError } = await dataQuery;

    if (dataError) {
      console.error('[api/maps] Data query error:', dataError);
      return errorResponse('FETCH_MAPS_FAILED', 'Failed to fetch maps', lang);
    }

    const likedMapIds = new Set<string>();
    const ids = (data || []).map((m) => m.id).filter(Boolean);
    if (ids.length > 0 && hasServiceRoleKey() && (user || guestId)) {
      try {
        let likesQuery = createServerSupabase()
          .from('map_likes')
          .select('map_id')
          .in('map_id', ids);
        likesQuery = user
          ? likesQuery.eq('user_id', user.id)
          : likesQuery.eq('guest_id', guestId);
        const { data: likes, error: likesError } = await likesQuery;
        if (!likesError) {
          (likes || []).forEach((like) => likedMapIds.add(like.map_id));
        }
      } catch (likeError) {
        console.warn('[api/maps] liked_by_me lookup skipped:', likeError);
      }
    }

    // ── 组装响应 ──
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
      liked_by_me: likedMapIds.has(m.id),
    }));

    return successResponse({
      success: true,
      data: list,
      pagination: {
        page,
        page_size: pageSize,
        total,
        total_pages: totalPages,
        has_next: page < totalPages,
        has_prev: page > 1,
      },
    });
  } catch (err: any) {
    console.error('[api/maps] Unexpected error:', err);
    return errorResponse('FETCH_MAPS_FAILED', 'Failed to fetch maps', lang);
  }
}
