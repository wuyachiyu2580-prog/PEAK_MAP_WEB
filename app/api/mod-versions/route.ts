import { supabase } from '@/lib/supabase';
import {
  parseLang,
  errorResponse,
  successResponse,
} from '@/lib/api-utils';

/**
 * GET /api/mod-versions
 *
 * 公开查询 MOD 版本列表，供 BepInEx 插件 / UnityWebRequest 等客户端消费。
 *
 * 查询参数：
 *   lang - 语言，可选；zh（默认）| en，仅影响 error_message
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const lang = parseLang(url.searchParams.get('lang'));

  try {
    const { data, error } = await supabase
      .from('mod_versions')
      .select('id, version_name, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[api/mod-versions] Supabase query error:', error);
      return errorResponse('FETCH_MOD_VERSIONS_FAILED', 'Failed to fetch mod versions', lang);
    }

    const list = (data || []).map((v) => ({
      id: v.id,
      version_name: v.version_name,
      created_at: v.created_at,
    }));

    return successResponse({
      success: true,
      data: list,
    });
  } catch (err: any) {
    console.error('[api/mod-versions] Unexpected error:', err);
    return errorResponse('FETCH_MOD_VERSIONS_FAILED', 'Failed to fetch mod versions', lang);
  }
}
