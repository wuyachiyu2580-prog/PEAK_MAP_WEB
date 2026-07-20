/**
 * Rate Limiter - In-memory IP-based rate limiting
 * Tracks request timestamps per IP for different action types
 */

type RateLimitEntry = {
  timestamps: number[];
};

// Separate stores for different action types
const uploadLimiter = new Map<string, RateLimitEntry>();
const downloadLimiter = new Map<string, RateLimitEntry>();
const loginLimiter = new Map<string, RateLimitEntry>();
const likeLimiter = new Map<string, RateLimitEntry>();

// Login lockout tracking
const loginFailures = new Map<string, { count: number; lockedUntil: number }>();

const UPLOAD_LIMIT = 5; // max uploads per window
const UPLOAD_WINDOW = 60 * 1000; // 60 seconds

const DOWNLOAD_LIMIT = 20; // max downloads per window
const DOWNLOAD_WINDOW = 60 * 1000; // 60 seconds

const LOGIN_LIMIT = 5; // max login attempts before lockout
const LOGIN_LOCKOUT_DURATION = 15 * 60 * 1000; // 15 minutes
const LIKE_LIMIT = 20;
const LIKE_WINDOW = 60 * 1000;

// Cleanup interval - remove stale entries every 5 minutes
const CLEANUP_INTERVAL = 5 * 60 * 1000;

function cleanupStore(store: Map<string, RateLimitEntry>, window: number) {
  const now = Date.now();
  store.forEach((entry, ip) => {
    entry.timestamps = entry.timestamps.filter((t) => now - t < window);
    if (entry.timestamps.length === 0) {
      store.delete(ip);
    }
  });
}

// Periodic cleanup
setInterval(() => {
  cleanupStore(uploadLimiter, UPLOAD_WINDOW);
  cleanupStore(downloadLimiter, DOWNLOAD_WINDOW);
  cleanupStore(likeLimiter, LIKE_WINDOW);
  // Cleanup login lockouts
  const now = Date.now();
  loginFailures.forEach((data, ip) => {
    if (data.lockedUntil > 0 && now > data.lockedUntil) {
      loginFailures.delete(ip);
    }
  });
}, CLEANUP_INTERVAL);

function checkRateLimit(
  store: Map<string, RateLimitEntry>,
  ip: string,
  limit: number,
  window: number
): { allowed: boolean; remaining: number; resetIn: number } {
  const now = Date.now();
  const entry = store.get(ip) || { timestamps: [] };

  // Remove timestamps outside the window
  entry.timestamps = entry.timestamps.filter((t) => now - t < window);

  if (entry.timestamps.length >= limit) {
    const oldestInWindow = entry.timestamps[0];
    const resetIn = Math.ceil((oldestInWindow + window - now) / 1000);
    return { allowed: false, remaining: 0, resetIn };
  }

  entry.timestamps.push(now);
  store.set(ip, entry);
  return { allowed: true, remaining: limit - entry.timestamps.length, resetIn: 0 };
}

export function checkUploadRateLimit(ip: string) {
  return checkRateLimit(uploadLimiter, ip, UPLOAD_LIMIT, UPLOAD_WINDOW);
}

export function checkDownloadRateLimit(ip: string) {
  return checkRateLimit(downloadLimiter, ip, DOWNLOAD_LIMIT, DOWNLOAD_WINDOW);
}

export function checkLikeRateLimit(ip: string) {
  return checkRateLimit(likeLimiter, ip, LIKE_LIMIT, LIKE_WINDOW);
}

export function checkLoginRateLimit(ip: string): { allowed: boolean; lockedFor?: number } {
  const data = loginFailures.get(ip);
  if (data && data.lockedUntil > 0) {
    const now = Date.now();
    if (now < data.lockedUntil) {
      return { allowed: false, lockedFor: Math.ceil((data.lockedUntil - now) / 1000) };
    }
    // Lock expired, reset
    loginFailures.delete(ip);
  }
  return { allowed: true };
}

export function recordLoginFailure(ip: string): void {
  const data = loginFailures.get(ip) || { count: 0, lockedUntil: 0 };
  data.count += 1;
  if (data.count >= LOGIN_LIMIT) {
    data.lockedUntil = Date.now() + LOGIN_LOCKOUT_DURATION;
    logSecurityEvent('LOGIN_LOCKOUT', ip, `Locked after ${data.count} failed attempts`);
  }
  loginFailures.set(ip, data);
}

export function resetLoginFailures(ip: string): void {
  loginFailures.delete(ip);
}

// --- Security Event Logging ---

export type SecurityEventType =
  | 'UPLOAD_RATE_LIMIT'
  | 'DOWNLOAD_RATE_LIMIT'
  | 'LOGIN_FAILURE'
  | 'LOGIN_LOCKOUT'
  | 'FILE_TYPE_REJECTED'
  | 'TOKEN_INVALID'
  | 'XSS_BLOCKED'
  | 'CSRF_BLOCKED'
  | 'MAP_UPDATE_FAILED'
  | 'MAP_DELETE_FAILED';

export function logSecurityEvent(
  type: SecurityEventType,
  ip: string,
  detail?: string
): void {
  const timestamp = new Date().toISOString();
  console.warn(`[SECURITY] ${timestamp} | ${type} | IP: ${ip} | ${detail || ''}`);
}

// --- Extract IP from request ---

export function getClientIP(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp;
  return '127.0.0.1';
}
