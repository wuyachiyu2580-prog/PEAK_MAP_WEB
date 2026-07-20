import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

// Token expires after 24 hours
const TOKEN_EXPIRY = 24 * 60 * 60 * 1000;

function getTokenSecret(): string {
  return process.env.ADMIN_TOKEN_SECRET || process.env.ADMIN_PASSWORD || '';
}

function sign(payload: string): string {
  return createHmac('sha256', getTokenSecret()).update(payload).digest('base64url');
}

export function generateToken(): string {
  const payload = `${Date.now()}.${randomBytes(32).toString('base64url')}`;
  return `${payload}.${sign(payload)}`;
}

// Kept as a no-op for compatibility with the existing login route. Signed
// tokens do not need a per-process session store and work across serverless instances.
export function storeToken(_token: string): void {
}

export function verifyToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 3) return false;

  const issuedAt = Number(parts[0]);
  if (!Number.isFinite(issuedAt)) return false;
  if (Date.now() - issuedAt > TOKEN_EXPIRY || issuedAt - Date.now() > 5 * 60 * 1000) {
    return false;
  }

  const expected = Buffer.from(sign(`${parts[0]}.${parts[1]}`));
  const received = Buffer.from(parts[2]);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

export function removeToken(_token: string): void {
}
