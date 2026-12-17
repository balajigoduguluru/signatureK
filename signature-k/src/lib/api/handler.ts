import { NextRequest, NextResponse } from 'next/server';
import {
  resolveRequestId,
  runWithRequestContext,
  getRequestContext,
} from '@/lib/observability/context';
import { logger } from '@/lib/observability/logger';
import { traceAsyncSpan } from '@/lib/observability/sentryNode';
import {
  checkSlidingWindowRateLimit,
  inferRateLimitPolicy,
  type RateLimitPolicyName,
  type SlidingRateLimitConfig,
} from '@/lib/security/redisRateLimit';
import { getClientIdentifier } from '@/lib/security/rateLimit';
import { applySecurityHeaders } from '@/lib/security/headers';
import {
  assertSameOriginForCookieMutation,
  requireRole,
} from '@/lib/auth/serverAuth';
import type { AppRole, Permission } from '@/lib/auth/rbac';
import { handleApiError } from '@/lib/utils/errors';

export interface ApiHandlerOptions {
  rateLimit?: RateLimitPolicyName | SlidingRateLimitConfig | false;
  routeName?: string;
  checkCsrf?: boolean;
  requiredRole?: AppRole;
  requiredPermissions?: readonly Permission[];
}

export type RouteContext<TParams = Record<string, string>> = {
  params: Promise<TParams>;
};

export type ApiRouteHandler<TParams = Record<string, string>> = (
  request: NextRequest,
  context: RouteContext<TParams>
) => Promise<NextResponse> | NextResponse;

export function withApiHandler<TParams = Record<string, string>>(
  handler: ApiRouteHandler<TParams>,
  options: ApiHandlerOptions = {}
) {
  return async (
    request: NextRequest,
    context: RouteContext<TParams> = { params: Promise.resolve({} as TParams) }
  ): Promise<NextResponse> => {
    const requestId = resolveRequestId(request.headers);
    const pathname = request.nextUrl?.pathname ?? new URL(request.url).pathname;
    const ip = getClientIdentifier(request);
    const startTime = Date.now();

    return runWithRequestContext(
      {
        requestId,
        method: request.method,
        path: pathname,
        ip,
        startTime,
      },
      async () => {
        let rateLimitHeaders: Headers | null = null;

        try {
          if (options.rateLimit !== false) {
            const policy = options.rateLimit ?? inferRateLimitPolicy(pathname);
            const rateResult = await checkSlidingWindowRateLimit(
              request,
              policy
            );
            rateLimitHeaders = rateResult.headers;

            if (rateResult.response) {
              rateResult.response.headers.set('X-Request-ID', requestId);
              applySecurityHeaders(rateResult.response.headers);
              return rateResult.response;
            }
          }

          if (options.checkCsrf !== false) {
            assertSameOriginForCookieMutation(request);
          }

          if (options.requiredRole) {
            await requireRole(
              options.requiredRole,
              options.requiredPermissions ?? [],
              request
            );
          }

          const response = await traceAsyncSpan(
            {
              name: `${request.method} ${options.routeName ?? pathname}`,
              op: 'http.server',
              attributes: {
                'http.request.method': request.method,
                'url.path': pathname,
                'signature_k.route': options.routeName ?? pathname,
              },
            },
            async () => handler(request, context)
          );
          response.headers.set('X-Request-ID', requestId);
          applySecurityHeaders(response.headers);

          if (rateLimitHeaders) {
            rateLimitHeaders.forEach((value, name) => {
              if (!response.headers.has(name)) {
                response.headers.set(name, value);
              }
            });
          }

          const ctx = getRequestContext();
          logger.info(
            {
              event: 'api.request_completed',
              route: options.routeName ?? pathname,
              status: response.status,
              durationMs: Date.now() - startTime,
              userId: ctx?.userId,
            },
            'API request completed'
          );

          return response;
        } catch (error) {
          const errorResponse = handleApiError(error, requestId);
          applySecurityHeaders(errorResponse.headers);

          if (rateLimitHeaders) {
            rateLimitHeaders.forEach((value, name) => {
              if (!errorResponse.headers.has(name)) {
                errorResponse.headers.set(name, value);
              }
            });
          }

          return errorResponse;
        }
      }
    );
  };
}
