import { createClient } from '@supabase/supabase-js';

// Service-role access is kept server-only. Set SUPABASE_SERVICE_ROLE_KEY in the
// deployment environment before applying the ownership RLS migration.
export function hasServiceRoleKey() {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function createServerSupabase(request?: Request) {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (serviceRoleKey) {
    return createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      serviceRoleKey,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );
  }

  const authorization = request?.headers.get('authorization');
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    authorization
      ? { global: { headers: { Authorization: authorization } } }
      : undefined,
  );
}
