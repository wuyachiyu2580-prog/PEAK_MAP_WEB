/**
 * 公开 API 通用工具函数
 * 供 /api/maps、/api/mod-versions 等接口复用
 */

// ── 错误文案映射 ──

const ERROR_MESSAGES: Record<string, Record<'zh'|'en', string>> = {
  FETCH_MAPS_FAILED: {
    zh: '获取地图列表失败',
    en: 'Failed to fetch maps',
  },
  FETCH_MOD_VERSIONS_FAILED: {
    zh: '获取 MOD 版本失败',
    en: 'Failed to fetch mod versions',
  },
  INVALID_PAGE: {
    zh: '页码无效',
    en: 'Invalid page',
  },
  INVALID_PAGE_SIZE: {
    zh: '每页数量无效',
    en: 'Invalid page size',
  },
};

// ── origin 提取 ──

/**
 * 从请求头中提取 origin，兼容代理转发
 * 优先级：x-forwarded-proto/host → request.url
 */
export function getOrigin(request: Request): string {
  try {
    const url = new URL(request.url);
    const proto = request.headers.get('x-forwarded-proto') || url.protocol.replace(':', '');
    const host = request.headers.get('x-forwarded-host') || url.host;
    return `${proto}://${host}`;
  } catch {
    return '';
  }
}

// ── URL 转换 ──

/** 判断是否已经是绝对 URL */
export function isAbsoluteUrl(url: string): boolean {
  return url.startsWith('http://') || url.startsWith('https://');
}

/** 把相对 URL（/api/r2/...）转成带上 origin 的绝对 URL */
export function makeAbsoluteUrl(url: string, origin: string): string {
  if (!url) return '';
  if (isAbsoluteUrl(url)) return url;
  if (!origin) return url;
  return `${origin}${url}`;
}

// ── 参数解析 ──

/** 解析正整数查询参数，带默认值和边界限制 */
export function parseIntParam(
  value: string | null,
  defaultValue: number,
  min: number,
  max: number,
): number {
  if (value === null || value === undefined) return defaultValue;
  const n = parseInt(value, 10);
  if (isNaN(n)) return defaultValue;
  return Math.max(min, Math.min(max, n));
}

/** 解析 lang 参数，只返回 zh/en，非法值默认 zh */
export function parseLang(param: string | null): 'zh' | 'en' {
  if (param === 'en') return 'en';
  return 'zh';
}

/** Keep user search input from changing the PostgREST filter expression. */
export function sanitizeSearchQuery(value: string): string {
  return value
    .replace(/[,%()*]/g, ' ')
    .replace(/[.*\\]/g, ' ')
    .replace(/["']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100);
}

// ── 排序校验 ──

export type ApiSortOption = 'newest' | 'downloads';

export function parseSort(param: string | null): ApiSortOption {
  if (param === 'downloads') return 'downloads';
  return 'newest';
}

// ── 错误响应 ──

/**
 * 构建统一错误响应 JSON
 * @param code      错误码（机器可读，如 FETCH_MAPS_FAILED）
 * @param fallbackEn 兜底英文错误信息
 * @param lang      客户端请求的语言
 */
export function errorResponse(
  code: string,
  fallbackEn: string,
  lang: 'zh' | 'en',
  status: number = 500,
): Response {
  const messages = ERROR_MESSAGES[code];
  const error_message = messages ? messages[lang] : (lang === 'zh' ? '服务器错误' : 'Server error');
  const error_detail = fallbackEn || 'Unknown error';

  return Response.json(
    {
      success: false,
      error_code: code,
      error: error_detail,
      error_message,
    },
    {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    },
  );
}

/**
 * 构建成功响应 JSON
 */
export function successResponse(data: unknown, status: number = 200): Response {
  return Response.json(data, {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
