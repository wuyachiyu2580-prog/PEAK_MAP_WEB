import { handleSignOut } from '@/lib/auth-sign-out';

export async function POST(request: Request) {
  return handleSignOut(request);
}
