import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_TTL_SECONDS,
  getSessionCookieOptions,
  issueSessionPair,
  resetSessionStoreForTests,
  revokeByRefreshToken,
  rotateRefreshToken,
  verifyAccessToken,
  verifyActiveAccessToken,
} from '@/lib/auth/session';

describe('Cookie Session Management & Sliding Refresh Rotation', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    resetSessionStoreForTests();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('sets HttpOnly, Secure, SameSite=Strict cookie options', () => {
    const accessOptions = getSessionCookieOptions(ACCESS_TOKEN_TTL_SECONDS);
    expect(accessOptions).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      path: '/',
      maxAge: 900,
    });

    const refreshOptions = getSessionCookieOptions(REFRESH_TOKEN_TTL_SECONDS);
    expect(refreshOptions.httpOnly).toBe(true);
    expect(refreshOptions.secure).toBe(true);
    expect(refreshOptions.sameSite).toBe('strict');
    expect(refreshOptions.maxAge).toBe(604_800);
  });

  it('issues 15-minute access tokens and rejects them after expiry', async () => {
    const pair = await issueSessionPair({
      userId: 'user-1',
      role: 'admin',
      email: 'studio@example.com',
    });

    const decoded = verifyAccessToken(pair.accessToken);
    expect(decoded).not.toBeNull();
    expect(decoded?.sub).toBe('user-1');
    expect(decoded?.role).toBe('admin');
    expect(decoded?.exp ? decoded.exp - decoded.iat : 0).toBe(900);

    // Advance 15 minutes + 1 second
    vi.advanceTimersByTime(15 * 60 * 1_000 + 1_000);
    expect(verifyAccessToken(pair.accessToken)).toBeNull();
  });

  it('rotates refresh tokens with sliding expiration', async () => {
    const initial = await issueSessionPair({
      userId: 'user-2',
      role: 'customer',
      email: 'client@example.com',
    });

    vi.advanceTimersByTime(3 * 24 * 60 * 60 * 1_000);

    const rotated = await rotateRefreshToken(initial.refreshToken);
    expect(rotated.ok).toBe(true);
    if (!rotated.ok) return;

    expect(rotated.generation).toBe(2);
    expect(rotated.refreshToken).not.toBe(initial.refreshToken);
    expect(rotated.accessToken).not.toBe(initial.accessToken);
  });

  it('detects refresh token reuse and revokes the entire session family', async () => {
    const initial = await issueSessionPair({
      userId: 'user-3',
      role: 'admin',
      email: 'admin@example.com',
    });

    // Legitimate client rotates refresh token once
    const firstRotation = await rotateRefreshToken(initial.refreshToken);
    expect(firstRotation.ok).toBe(true);
    if (!firstRotation.ok) return;

    // Replaying the stale initial refresh token triggers reuse detection
    const replayAttempt = await rotateRefreshToken(initial.refreshToken);
    expect(replayAttempt.ok).toBe(false);
    if (!replayAttempt.ok) {
      expect(replayAttempt.reason).toBe('reuse_detected');
    }

    // Even the legitimate newer refresh token and active access token in that family are now revoked
    const postReplayAttempt = await rotateRefreshToken(firstRotation.refreshToken);
    expect(postReplayAttempt.ok).toBe(false);
    if (!postReplayAttempt.ok) {
      expect(postReplayAttempt.reason).toBe('session_revoked');
    }

    const activeAccessCheck = await verifyActiveAccessToken(firstRotation.accessToken);
    expect(activeAccessCheck).toBeNull();
  });

  it('revokes session family on logout', async () => {
    const pair = await issueSessionPair({
      userId: 'user-4',
      role: 'customer',
      email: 'logout@example.com',
    });

    await revokeByRefreshToken(pair.refreshToken);

    const afterLogout = await rotateRefreshToken(pair.refreshToken);
    expect(afterLogout.ok).toBe(false);
  });
});
