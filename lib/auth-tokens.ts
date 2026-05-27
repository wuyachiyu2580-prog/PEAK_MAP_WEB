// In-memory token store (resets on server restart - sufficient for demo)
// In production, use Redis or database-backed sessions
// Use globalThis to survive Next.js hot reloads in development

const globalForTokens = globalThis as unknown as {
  _validTokens?: Map<string, { createdAt: number }>;
};

if (!globalForTokens._validTokens) {
  globalForTokens._validTokens = new Map<string, { createdAt: number }>();
}

const validTokens = globalForTokens._validTokens;

// Token expires after 24 hours
const TOKEN_EXPIRY = 24 * 60 * 60 * 1000;

export function generateToken(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let token = '';
  for (let i = 0; i < 64; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

export function storeToken(token: string): void {
  // Clean up expired tokens
  const now = Date.now();
  validTokens.forEach((data, t) => {
    if (now - data.createdAt > TOKEN_EXPIRY) {
      validTokens.delete(t);
    }
  });
  validTokens.set(token, { createdAt: now });
}

export function verifyToken(token: string): boolean {
  const data = validTokens.get(token);
  if (!data) return false;
  if (Date.now() - data.createdAt > TOKEN_EXPIRY) {
    validTokens.delete(token);
    return false;
  }
  return true;
}

export function removeToken(token: string): void {
  validTokens.delete(token);
}
