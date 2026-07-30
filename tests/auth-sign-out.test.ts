import assert from 'node:assert/strict';
import test from 'node:test';
import { handleSignOut } from '../lib/auth-sign-out';

type SignOutClient = NonNullable<Parameters<typeof handleSignOut>[1]>;

function makeRequest(authorization?: string) {
  const headers = authorization ? { Authorization: authorization } : undefined;
  return new Request('http://localhost/api/auth/sign-out', {
    method: 'POST',
    headers,
    body: '{}',
  });
}

function makeClient(options: {
  userError?: object | null;
  signOutError?: object | null;
}) {
  const calls = {
    getUser: [] as string[],
    signOut: [] as Array<[string, string | undefined]>,
  };

  const client = {
    auth: {
      getUser: async (token: string) => {
        calls.getUser.push(token);
        return {
          data: { user: options.userError ? null : { id: 'user-id' } },
          error: options.userError ?? null,
        };
      },
      admin: {
        signOut: async (token: string, scope?: string) => {
          calls.signOut.push([token, scope]);
          return { data: null, error: options.signOutError ?? null };
        },
      },
    },
  } as unknown as SignOutClient;

  return { client, calls };
}

async function readBody(response: Response) {
  return response.json() as Promise<Record<string, unknown>>;
}

test('rejects a request without Authorization', async () => {
  const response = await handleSignOut(makeRequest());

  assert.equal(response.status, 401);
  assert.deepEqual(await readBody(response), {
    success: false,
    error: 'Missing or invalid Bearer token',
  });
  assert.equal(response.headers.get('cache-control'), 'no-store');
});

test('rejects an incorrectly formatted Bearer token', async () => {
  const { client, calls } = makeClient({});
  const response = await handleSignOut(makeRequest('Basic test-access-token'), client);

  assert.equal(response.status, 401);
  assert.deepEqual(await readBody(response), {
    success: false,
    error: 'Missing or invalid Bearer token',
  });
  assert.deepEqual(calls.getUser, []);
  assert.deepEqual(calls.signOut, []);
});

test('revokes only the current session for a valid access token', async () => {
  const { client, calls } = makeClient({});
  const token = 'test-access-token';
  const response = await handleSignOut(makeRequest(`Bearer ${token}`), client);

  assert.equal(response.status, 200);
  assert.deepEqual(await readBody(response), { success: true });
  assert.deepEqual(calls.getUser, [token]);
  assert.deepEqual(calls.signOut, [[token, 'local']]);
  assert.equal(response.headers.get('cache-control'), 'no-store');
});

test('returns unauthorized and does not revoke an expired or revoked token', async () => {
  const { client, calls } = makeClient({ userError: { message: 'Invalid JWT', status: 401 } });
  const response = await handleSignOut(makeRequest('Bearer expired-or-revoked-token'), client);

  assert.equal(response.status, 401);
  assert.deepEqual(await readBody(response), {
    success: false,
    error: 'Invalid or expired access token',
  });
  assert.deepEqual(calls.signOut, []);
});

test('returns an upstream error when session revocation fails', async () => {
  const { client } = makeClient({ signOutError: { message: 'revocation failed' } });
  const response = await handleSignOut(makeRequest('Bearer test-access-token'), client);

  assert.equal(response.status, 502);
  assert.deepEqual(await readBody(response), {
    success: false,
    error: 'Failed to revoke session',
  });
  assert.equal(response.headers.get('cache-control'), 'no-store');
});
