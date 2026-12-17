import * as Sentry from '@sentry/nextjs';
import { getRequestContext, getRequestId } from './context';
import { scrubPiiValue, scrubSentryEvent } from './sentry';

export interface CaptureServerExceptionContext {
  route?: string;
  statusCode?: number;
  extra?: Record<string, unknown>;
}

/**
 * Enriches server exceptions with AsyncLocalStorage correlation IDs and
 * scrubs any residual PII before dispatching to Sentry.
 */
export function captureServerException(
  error: unknown,
  context: CaptureServerExceptionContext = {}
): string | undefined {
  const reqCtx = getRequestContext();
  const requestId = getRequestId();

  return Sentry.withScope((scope) => {
    if (requestId) {
      scope.setTag('correlation_id', requestId);
      scope.setTag('requestId', requestId);
    }

    if (context.route ?? reqCtx?.path) {
      scope.setTag('route', context.route ?? reqCtx?.path ?? 'unknown');
    }

    if (reqCtx?.method) {
      scope.setTag('http.method', reqCtx.method);
    }

    if (context.statusCode !== undefined) {
      scope.setTag('http.status_code', String(context.statusCode));
    }

    if (reqCtx?.userId) {
      scope.setUser({ id: reqCtx.userId });
    }

    if (context.extra) {
      scope.setExtras(
        scrubPiiValue(context.extra) as Record<string, unknown>
      );
    }

    return Sentry.captureException(error);
  });
}

export interface TraceSpanOptions {
  name: string;
  op: string;
  attributes?: Record<string, string | number | boolean | undefined>;
}

/**
 * Wraps an async server operation in a Sentry distributed tracing span,
 * tagging the active X-Request-ID correlation ID when present.
 */
export async function traceAsyncSpan<T>(
  options: TraceSpanOptions,
  fn: () => Promise<T>
): Promise<T> {
  const requestId = getRequestId();
  const cleanAttributes: Record<string, string | number | boolean> = {};

  if (options.attributes) {
    for (const [key, val] of Object.entries(options.attributes)) {
      if (val !== undefined) {
        cleanAttributes[key] = val;
      }
    }
  }

  if (requestId) {
    cleanAttributes['signature_k.request_id'] = requestId;
  }

  return Sentry.startSpan(
    {
      name: options.name,
      op: options.op,
      attributes: cleanAttributes,
    },
    fn
  );
}

export function applyServerCorrelationAndScrub<T extends object>(event: T): T {
  const requestId = getRequestId();
  const reqCtx = getRequestContext();
  const scrubbed = scrubSentryEvent(event, { correlationId: requestId });

  if (reqCtx?.userId && typeof scrubbed === 'object' && scrubbed !== null) {
    const target = scrubbed as Record<string, unknown>;
    target.user = {
      ...(typeof target.user === 'object' && target.user !== null
        ? (target.user as Record<string, unknown>)
        : {}),
      id: reqCtx.userId,
    };
  }

  return scrubbed;
}
