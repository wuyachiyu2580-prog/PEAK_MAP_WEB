import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

function createAuthClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}

type AuthClient = ReturnType<typeof createAuthClient>;

function jsonResponse(body: { success: boolean; error?: string }, status: number) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

function getBearerToken(request: Request) {
  const authorization = request.headers.get('authorization');
  const match = authorization?.match(/^Bearer\s+(\S+)$/i);
  return match?.[1] || null;
}

export async function handleSignOut(request: Request, authClient?: AuthClient) {
  const accessToken = getBearerToken(request);
  if (!accessToken) {
    return jsonResponse({ success: false, error: 'Missing or invalid Bearer token' }, 401);
  }

  const client = authClient ?? createAuthClient();

  let userResult;
  try {
    userResult = await client.auth.getUser(accessToken);
  } catch {
    return jsonResponse({ success: false, error: 'Invalid or expired access token' }, 401);
  }

  if (userResult.error || !userResult.data.user) {
    return jsonResponse({ success: false, error: 'Invalid or expired access token' }, 401);
  }

  try {
    const { error } = await client.auth.admin.signOut(accessToken, 'local');
    if (error) {
      return jsonResponse({ success: false, error: 'Failed to revoke session' }, 502);
    }
  } catch {
    return jsonResponse({ success: false, error: 'Failed to revoke session' }, 502);
  }

  return jsonResponse({ success: true }, 200);
}
