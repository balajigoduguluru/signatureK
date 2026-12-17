import {
  createHash,
  createHmac,
  randomBytes,
  randomUUID,
  timingSafeEqual,
} from 'node:crypto';
import type { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/observability/logger';
import { getRedisClient, markRedisUnavailable } from '@/lib/security/redis';

export const ACCESS_COOKIE_NAME = 'sk_access_token';
export const REFRESH_COOKIE_NAME = 'sk_refresh_token';

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60; // 15 minutes
export const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days sliding

const TOKEN_ISSUER = 'signature-k';
const FAMILY_KEY_PREFIX = 'sk:rt_family:';
const MAX_USED_HASH_HISTORY = 50;

export type TokenType = 'access' | 'refresh';

export interface SessionTokenPayload {
  sub: string;
  role: string;
  email: string;
  sid: string;
  jti: string;
  typ: TokenType;
  gen?: number;
  iss: string;
  iat: number;
  exp: number;
}

export interface RefreshFamilyState {
  familyId: string;
  userId: string;
  role: string;
  email: string;
  currentTokenHash: string;
  usedTokenHashes: string[];
  generation: number;
  revoked: boolean;
  revokedReason?: string;
  createdAt: number;
  updatedAt: number;
  expiresAt: number;
}

export interface IssuedSessionPair {
  accessToken: string;
  refreshToken: string;
  familyId: string;
  expiresIn: number;
  refreshExpiresIn: number;
}

export type RefreshRotationResult =
  | {
      ok: true;
      accessToken: string;
      refreshToken: string;
      familyId: string;
      userId: string;
      role: string;
      email: string;
      generation: number;
      expiresIn: number;
    }
  | {
      ok: false;
      reason:
        | 'invalid_token'
        | 'session_not_found'
        | 'session_revoked'
        | 'session_expired'
        | 'reuse_detected';
      familyId?: string;
      userId?: string;
    };

export interface SessionCookieOptions {
  httpOnly: true;
  secure: true;
  sameSite: 'strict';
  path: '/';
  maxAge: number;
}

const globalForSession = globalThis as typeof globalThis & {
  __skEphemeralSessionSecret?: Buffer;
  __skRefreshFamilies?: Map<string, RefreshFamilyState>;
};

const memoryFamilyStore =
  globalForSession.__skRefreshFamilies ??
  new Map<string, RefreshFamilyState>();

if (!globalForSession.__skRefreshFamilies) {
  globalForSession.__skRefreshFamilies = memoryFamilyStore;
}

export function resetSessionStoreForTests(): void {
  memoryFamilyStore.clear();
}

function getSigningKey(): Buffer {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length > 0) {
    return createHash('sha256').update(configured, 'utf8').digest();
  }
  if (!globalForSession.__skEphemeralSessionSecret) {
    globalForSession.__skEphemeralSessionSecret = randomBytes(32);
  }
  return globalForSession.__skEphemeralSessionSecret;
}

function sha256Hex(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): Buffer {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4;
  const padded = pad ? normalized + '='.repeat(4 - pad) : normalized;
  return Buffer.from(padded, 'base64');
}

function signJwt(payload: SessionTokenPayload): string {
  const headerSegment = base64UrlEncode(
    JSON.stringify({ alg: 'HS256', typ: 'JWT' })
  );
  const payloadSegment = base64UrlEncode(JSON.stringify(payload));
  const signingInput = `${headerSegment}.${payloadSegment}`;
  const signature = createHmac('sha256', getSigningKey())
    .update(signingInput)
    .digest();
  return `${signingInput}.${base64UrlEncode(signature)}`;
}

export function verifyJwt(
  token: string,
  expectedType: TokenType
): SessionTokenPayload | null {
  if (!token || typeof token !== 'string') return null;

  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [headerSeg, payloadSeg, sigSeg] = parts;
  if (!headerSeg || !payloadSeg || !sigSeg) return null;

  try {
    const header = JSON.parse(
      base64UrlDecode(headerSeg).toString('utf8')
    ) as { alg?: string; typ?: string };
    if (header.alg !== 'HS256' || header.typ !== 'JWT') return null;

    const signingInput = `${headerSeg}.${payloadSeg}`;
    const expectedSig = createHmac('sha256', getSigningKey())
      .update(signingInput)
      .digest();
    const providedSig = base64UrlDecode(sigSeg);

    if (
      expectedSig.length !== providedSig.length ||
      !timingSafeEqual(expectedSig, providedSig)
    ) {
      return null;
    }

    const payload = JSON.parse(
      base64UrlDecode(payloadSeg).toString('utf8')
    ) as SessionTokenPayload;

    if (
      payload.iss !== TOKEN_ISSUER ||
      payload.typ !== expectedType ||
      !payload.sub ||
      !payload.sid ||
      !payload.jti ||
      typeof payload.exp !== 'number'
    ) {
      return null;
    }

    const nowSeconds = Math.floor(Date.now() / 1_000);
    if (payload.exp <= nowSeconds) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export function verifyAccessToken(token: string): SessionTokenPayload | null {
  return verifyJwt(token, 'access');
}

export function verifyRefreshTokenJwt(
  token: string
): SessionTokenPayload | null {
  return verifyJwt(token, 'refresh');
}

function buildTokenPair(params: {
  userId: string;
  role: string;
  email: string;
  familyId: string;
  generation: number;
}): { accessToken: string; refreshToken: string } {
  const nowSeconds = Math.floor(Date.now() / 1_000);

  const accessPayload: SessionTokenPayload = {
    sub: params.userId,
    role: params.role,
    email: params.email,
    sid: params.familyId,
    jti: randomUUID(),
    typ: 'access',
    gen: params.generation,
    iss: TOKEN_ISSUER,
    iat: nowSeconds,
    exp: nowSeconds + ACCESS_TOKEN_TTL_SECONDS,
  };

  const refreshPayload: SessionTokenPayload = {
    sub: params.userId,
    role: params.role,
    email: params.email,
    sid: params.familyId,
    jti: randomUUID(),
    typ: 'refresh',
    gen: params.generation,
    iss: TOKEN_ISSUER,
    iat: nowSeconds,
    exp: nowSeconds + REFRESH_TOKEN_TTL_SECONDS,
  };

  return {
    accessToken: signJwt(accessPayload),
    refreshToken: signJwt(refreshPayload),
  };
}

async function saveFamilyState(state: RefreshFamilyState): Promise<void> {
  memoryFamilyStore.set(state.familyId, state);

  const ttlSeconds = Math.max(
    1,
    Math.ceil((state.expiresAt - Date.now()) / 1_000)
  );
  const redis = await getRedisClient();
  if (redis) {
    try {
      await redis.set(
        `${FAMILY_KEY_PREFIX}${state.familyId}`,
        JSON.stringify(state),
        'EX',
        ttlSeconds
      );
    } catch (err) {
      markRedisUnavailable(
        err instanceof Error ? err.message : 'session store write error'
      );
    }
  }
}

async function loadFamilyState(
  familyId: string
): Promise<RefreshFamilyState | null> {
  const redis = await getRedisClient();
  if (redis) {
    try {
      const raw = await redis.get(`${FAMILY_KEY_PREFIX}${familyId}`);
      if (raw) {
        const parsed = JSON.parse(raw) as RefreshFamilyState;
        memoryFamilyStore.set(familyId, parsed);
        return parsed;
      }
    } catch (err) {
      markRedisUnavailable(
        err instanceof Error ? err.message : 'session store read error'
      );
    }
  }

  return memoryFamilyStore.get(familyId) ?? null;
}

export async function issueSessionPair(params: {
  userId: string;
  role: string;
  email: string;
}): Promise<IssuedSessionPair> {
  const familyId = randomUUID();
  const generation = 1;
  const { accessToken, refreshToken } = buildTokenPair({
    userId: params.userId,
    role: params.role,
    email: params.email,
    familyId,
    generation,
  });

  const nowMs = Date.now();
  const state: RefreshFamilyState = {
    familyId,
    userId: params.userId,
    role: params.role,
    email: params.email,
    currentTokenHash: sha256Hex(refreshToken),
    usedTokenHashes: [],
    generation,
    revoked: false,
    createdAt: nowMs,
    updatedAt: nowMs,
    expiresAt: nowMs + REFRESH_TOKEN_TTL_SECONDS * 1_000,
  };

  await saveFamilyState(state);

  logger.info(
    {
      event: 'auth.session_issued',
      userId: params.userId,
      familyId,
      generation,
    },
    'Session token pair issued'
  );

  return {
    accessToken,
    refreshToken,
    familyId,
    expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    refreshExpiresIn: REFRESH_TOKEN_TTL_SECONDS,
  };
}

export async function rotateRefreshToken(
  rawRefreshToken: string
): Promise<RefreshRotationResult> {
  const payload = verifyRefreshTokenJwt(rawRefreshToken);
  if (!payload) {
    return { ok: false, reason: 'invalid_token' };
  }

  const family = await loadFamilyState(payload.sid);
  if (!family) {
    return {
      ok: false,
      reason: 'session_not_found',
      familyId: payload.sid,
      userId: payload.sub,
    };
  }

  if (family.revoked) {
    return {
      ok: false,
      reason: 'session_revoked',
      familyId: family.familyId,
      userId: family.userId,
    };
  }

  const nowMs = Date.now();
  if (nowMs >= family.expiresAt) {
    family.revoked = true;
    family.revokedReason = 'expired';
    family.updatedAt = nowMs;
    await saveFamilyState(family);
    return {
      ok: false,
      reason: 'session_expired',
      familyId: family.familyId,
      userId: family.userId,
    };
  }

  const presentedHash = sha256Hex(rawRefreshToken);
  const isReuse =
    presentedHash !== family.currentTokenHash ||
    family.usedTokenHashes.includes(presentedHash);

  if (isReuse) {
    family.revoked = true;
    family.revokedReason = 'refresh_token_reuse_detected';
    family.currentTokenHash = '';
    family.updatedAt = nowMs;
    await saveFamilyState(family);

    logger.warn(
      {
        event: 'auth.refresh_token_reuse_detected',
        familyId: family.familyId,
        userId: family.userId,
        presentedGeneration: payload.gen,
        expectedGeneration: family.generation,
      },
      'Refresh token reuse detected; entire session family revoked'
    );

    return {
      ok: false,
      reason: 'reuse_detected',
      familyId: family.familyId,
      userId: family.userId,
    };
  }

  const nextGeneration = family.generation + 1;
  const { accessToken, refreshToken } = buildTokenPair({
    userId: family.userId,
    role: family.role,
    email: family.email,
    familyId: family.familyId,
    generation: nextGeneration,
  });

  const nextUsedHashes = [...family.usedTokenHashes, presentedHash];
  if (nextUsedHashes.length > MAX_USED_HASH_HISTORY) {
    nextUsedHashes.splice(0, nextUsedHashes.length - MAX_USED_HASH_HISTORY);
  }

  const updatedFamily: RefreshFamilyState = {
    ...family,
    currentTokenHash: sha256Hex(refreshToken),
    usedTokenHashes: nextUsedHashes,
    generation: nextGeneration,
    updatedAt: nowMs,
    // Sliding TTL extended from current refresh timestamp
    expiresAt: nowMs + REFRESH_TOKEN_TTL_SECONDS * 1_000,
  };

  await saveFamilyState(updatedFamily);

  logger.info(
    {
      event: 'auth.session_rotated',
      userId: family.userId,
      familyId: family.familyId,
      generation: nextGeneration,
    },
    'Refresh token rotated cleanly'
  );

  return {
    ok: true,
    accessToken,
    refreshToken,
    familyId: family.familyId,
    userId: family.userId,
    role: family.role,
    email: family.email,
    generation: nextGeneration,
    expiresIn: ACCESS_TOKEN_TTL_SECONDS,
  };
}

export async function isSessionFamilyActive(
  familyId: string
): Promise<boolean> {
  const family = await loadFamilyState(familyId);
  if (!family) return true; // Allows stateless verification across isolated cold starts if Redis isn't provisioned
  return !family.revoked && Date.now() < family.expiresAt;
}

export async function revokeSessionFamily(
  familyId: string,
  reason = 'logout'
): Promise<void> {
  const family = await loadFamilyState(familyId);
  if (!family) return;
  family.revoked = true;
  family.revokedReason = reason;
  family.currentTokenHash = '';
  family.updatedAt = Date.now();
  await saveFamilyState(family);
}

export async function revokeByRefreshToken(
  rawRefreshToken: string | undefined
): Promise<void> {
  if (!rawRefreshToken) return;
  const payload = verifyRefreshTokenJwt(rawRefreshToken);
  if (payload?.sid) {
    await revokeSessionFamily(payload.sid, 'user_logout');
  }
}

export function getSessionCookieOptions(
  maxAgeSeconds: number
): SessionCookieOptions {
  return {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    path: '/',
    maxAge: maxAgeSeconds,
  };
}

export function setSessionCookiesOnResponse(
  response: NextResponse,
  tokens: { accessToken: string; refreshToken: string }
): void {
  response.cookies.set(
    ACCESS_COOKIE_NAME,
    tokens.accessToken,
    getSessionCookieOptions(ACCESS_TOKEN_TTL_SECONDS)
  );
  response.cookies.set(
    REFRESH_COOKIE_NAME,
    tokens.refreshToken,
    getSessionCookieOptions(REFRESH_TOKEN_TTL_SECONDS)
  );
}

export function clearSessionCookiesOnResponse(response: NextResponse): void {
  response.cookies.set(ACCESS_COOKIE_NAME, '', getSessionCookieOptions(0));
  response.cookies.set(REFRESH_COOKIE_NAME, '', getSessionCookieOptions(0));
}

export function readAccessTokenFromRequest(
  request: NextRequest
): string | null {
  const cookieToken = request.cookies.get(ACCESS_COOKIE_NAME)?.value;
  if (cookieToken) return cookieToken;

  const authHeader = request.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token.split('.').length === 3) {
      return token;
    }
  }
  return null;
}

export async function verifyActiveAccessToken(
  token: string
): Promise<SessionTokenPayload | null> {
  const payload = verifyAccessToken(token);
  if (!payload) return null;

  const active = await isSessionFamilyActive(payload.sid);
  if (!active) return null;

  return payload;
}
