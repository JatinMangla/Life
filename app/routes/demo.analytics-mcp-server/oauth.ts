// OAuth 2.1 with PKCE against the same key store the tools use. Pure apart from s256.
import type { StoredKey, World } from './engine';

export const TTL = {
  pending: 10 * 60_000,
  code: 10 * 60_000,
  token: 60 * 60_000,
  refresh: 60 * 60_000 + 30 * 24 * 60 * 60_000,
};

export const base64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

export const randomId = (length = 12) =>
  base64Url(crypto.getRandomValues(new Uint8Array(length)));

export async function s256(verifier: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return base64Url(new Uint8Array(digest));
}

const put = (world: World, key: string, value: StoredKey): World => ({
  ...world,
  keys: { ...world.keys, [key]: value },
});

/** Read and delete in one step, so a key can only be used once. */
export function getDel(world: World, key: string, now: number) {
  const stored = world.keys[key];
  if (!stored) return { world, value: undefined };

  const keys = { ...world.keys };
  delete keys[key];
  const live = stored.expiresAt === null || stored.expiresAt > now;

  return { world: { ...world, keys }, value: live ? stored : undefined };
}

export const registerClient = (world: World, clientId: string) =>
  put(world, `client:${clientId}`, { holds: 'Registered OAuth client', expiresAt: null });

export const startAuthorisation = (world: World, txn: string, challenge: string, now: number) =>
  put(world, `pending:${txn}`, {
    holds: 'In-flight authorisation request',
    expiresAt: now + TTL.pending,
    value: challenge,
  });

export function grantConsent(world: World, txn: string, code: string, now: number) {
  const { world: next, value } = getDel(world, `pending:${txn}`, now);
  if (!value) return { world: next, ok: false };

  return {
    world: put(next, `code:${code}`, {
      holds: 'Authorisation code',
      expiresAt: now + TTL.code,
      value: value.value,
    }),
    ok: true,
  };
}

export const issueTokens = (world: World, token: string, refresh: string, now: number) =>
  put(
    put(world, `token:${token}`, {
      holds: 'Access token, bound to maren',
      expiresAt: now + TTL.token,
    }),
    `refresh:${refresh}`,
    { holds: 'Pointer to its access token', expiresAt: now + TTL.refresh }
  );

export function exchangeCode(
  world: World,
  { code, challenge, token, refresh }: Record<'code' | 'challenge' | 'token' | 'refresh', string>,
  now: number
) {
  const { world: next, value } = getDel(world, `code:${code}`, now);

  if (!value) {
    return {
      world: next,
      ok: false,
      error: 'invalid_grant: the code is unknown, expired or already used.',
    };
  }
  // The code is already gone: a wrong verifier burns it.
  if (value.value !== challenge) {
    return { world: next, ok: false, error: 'invalid_grant: the code verifier does not match.' };
  }

  return { world: issueTokens(next, token, refresh, now), ok: true, error: '' };
}
