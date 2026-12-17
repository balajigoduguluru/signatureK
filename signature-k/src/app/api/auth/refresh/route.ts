import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import {
  clearSessionCookiesOnResponse,
  REFRESH_COOKIE_NAME,
  rotateRefreshToken,
  setSessionCookiesOnResponse,
} from '@/lib/auth/session';
import { AuthenticationError } from '@/lib/utils/errors';

export const POST = withApiHandler(
  async (request: NextRequest) => {
    const rawRefreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;
    if (!rawRefreshToken) {
      const response = NextResponse.json(
        { success: false, error: 'Refresh token missing' },
        { status: 401 }
      );
      clearSessionCookiesOnResponse(response);
      return response;
    }

    const rotated = await rotateRefreshToken(rawRefreshToken);

    if (!rotated.ok) {
      const message =
        rotated.reason === 'reuse_detected'
          ? 'Refresh token reuse detected. Session revoked for security.'
          : 'Session expired or revoked. Please sign in again.';
      const errorResponse = NextResponse.json(
        {
          success: false,
          error: message,
          code: rotated.reason.toUpperCase(),
        },
        { status: 401 }
      );
      clearSessionCookiesOnResponse(errorResponse);
      return errorResponse;
    }

    if (!rotated.accessToken || !rotated.refreshToken) {
      throw new AuthenticationError('Failed to rotate session token');
    }

    const response = NextResponse.json(
      {
        success: true,
        data: {
          expiresIn: rotated.expiresIn,
          generation: rotated.generation,
        },
        error: null,
      },
      { status: 200 }
    );

    setSessionCookiesOnResponse(response, {
      accessToken: rotated.accessToken,
      refreshToken: rotated.refreshToken,
    });

    return response;
  },
  { rateLimit: 'auth', routeName: 'auth.refresh' }
);
