/**
 * Security utilities - Input sanitization, file validation, CSRF protection
 */

// --- XSS / Input Sanitization ---

const MALICIOUS_PATTERNS = [
  /<script/i,
  /javascript:/i,
  /on\w+\s*=/i, // onclick=, onerror=, etc.
  /data:\s*text\/html/i,
  /vbscript:/i,
  /expression\s*\(/i,
];

export function containsMaliciousContent(input: string): boolean {
  return MALICIOUS_PATTERNS.some((pattern) => pattern.test(input));
}

export function sanitizeTextInput(input: string): { safe: boolean; sanitized: string } {
  if (containsMaliciousContent(input)) {
    return { safe: false, sanitized: '' };
  }
  // Trim and limit length
  const sanitized = input.trim().slice(0, 500);
  return { safe: true, sanitized };
}

export function validateMapMetadata(fields: {
  name: string;
  author: string;
  description?: string;
  mod_version: string;
}): { valid: boolean; error?: string } {
  const { name, author, description, mod_version } = fields;

  if (!name || !author || !mod_version) {
    return { valid: false, error: '缺少必填字段' };
  }

  if (name.length > 100) return { valid: false, error: '地图名称过长（最多100字符）' };
  if (author.length > 50) return { valid: false, error: '作者名称过长（最多50字符）' };
  if (mod_version.length > 20) return { valid: false, error: 'MOD版本过长（最多20字符）' };
  if (description && description.length > 2000) return { valid: false, error: '描述过长（最多2000字符）' };

  // Check each field for malicious content
  const fieldsToCheck = [
    { value: name, label: '地图名称' },
    { value: author, label: '作者' },
    { value: mod_version, label: 'MOD版本' },
  ];
  if (description) fieldsToCheck.push({ value: description, label: '描述' });

  for (const field of fieldsToCheck) {
    if (containsMaliciousContent(field.value)) {
      return { valid: false, error: `${field.label}包含不允许的内容` };
    }
  }

  return { valid: true };
}

// --- File Type Validation ---

const ALLOWED_JSON_MIMES = ['application/json', 'text/plain'];
const ALLOWED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const FORBIDDEN_MIMES = ['image/svg+xml'];

const ALLOWED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];

export function validateJsonFile(
  fileName: string,
  mimeType: string,
  size: number
): { valid: boolean; error?: string } {
  const MAX_SIZE = 2 * 1024 * 1024; // 2MB

  if (size > MAX_SIZE) {
    return { valid: false, error: 'JSON文件不能超过2MB' };
  }

  const ext = getFileExtension(fileName);
  if (ext !== '.json') {
    return { valid: false, error: '文件扩展名必须为 .json' };
  }

  if (!ALLOWED_JSON_MIMES.includes(mimeType)) {
    return { valid: false, error: `不允许的MIME类型: ${mimeType}` };
  }

  return { valid: true };
}

export function validateImageFile(
  fileName: string,
  mimeType: string,
  size: number
): { valid: boolean; error?: string } {
  const MAX_SIZE = 1 * 1024 * 1024; // 1MB

  if (size > MAX_SIZE) {
    return { valid: false, error: '图片文件不能超过1MB' };
  }

  // Explicitly block SVG
  if (FORBIDDEN_MIMES.includes(mimeType)) {
    return { valid: false, error: '不允许上传SVG文件（安全原因）' };
  }

  const ext = getFileExtension(fileName);
  if (!ALLOWED_IMAGE_EXTENSIONS.includes(ext)) {
    return { valid: false, error: `不允许的图片扩展名: ${ext}` };
  }

  if (!ALLOWED_IMAGE_MIMES.includes(mimeType)) {
    return { valid: false, error: `不允许的MIME类型: ${mimeType}` };
  }

  return { valid: true };
}

// --- File Name Safety ---

export function sanitizeFileName(originalName: string): string {
  // Remove path traversal characters
  let safe = originalName.replace(/\.\.\//g, '').replace(/\.\.\\/g, '');
  safe = safe.replace(/[\/\\]/g, ''); // Remove slashes
  safe = safe.replace(/[^a-zA-Z0-9._\-\u4e00-\u9fa5]/g, '_'); // Allow alphanumeric, dots, hyphens, Chinese chars
  return safe;
}

export function generateSafeStoragePath(originalName: string, prefix: string, pinyinSuffix?: string): string {
  const ext = getFileExtension(originalName);
  // Use timestamp + random string for uniqueness (UUID-like)
  const uniqueId = `${Date.now()}-${generateRandomString(16)}`;
  // Append pinyin suffix if provided (e.g. _wodetitu)
  const suffix = pinyinSuffix ? `_${pinyinSuffix}` : '';
  return `${prefix}/${uniqueId}${suffix}${ext}`;
}

function getFileExtension(fileName: string): string {
  const lastDot = fileName.lastIndexOf('.');
  if (lastDot === -1) return '';
  return fileName.slice(lastDot).toLowerCase();
}

function generateRandomString(length: number): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// --- CSRF Protection ---

export function validateReferer(request: Request, allowedOrigins?: string[]): boolean {
  const referer = request.headers.get('referer');
  const origin = request.headers.get('origin');

  // If no allowed origins specified, accept any (for development)
  if (!allowedOrigins || allowedOrigins.length === 0) return true;

  const source = origin || referer;
  if (!source) return false;

  return allowedOrigins.some((allowed) => source.startsWith(allowed));
}

export function isWriteMethod(request: Request): boolean {
  const method = request.method.toUpperCase();
  return ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);
}
