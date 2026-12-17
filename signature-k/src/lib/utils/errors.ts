import { NextResponse } from 'next/server';
import { logger } from '@/lib/observability/logger';
import { getRequestId } from '@/lib/observability/context';
import { captureServerException } from '@/lib/observability/sentryNode';

export class AppError extends Error {
  statusCode: number;
  code: string;

  constructor(message: string, statusCode: number, code: string) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400, 'VALIDATION_ERROR');
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication required') {
    super(message, 401, 'AUTHENTICATION_ERROR');
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string = 'Permission denied') {
    super(message, 403, 'AUTHORIZATION_ERROR');
  }
}

export class NotFoundError extends AppError {
  constructor(message: string = 'Resource not found') {
    super(message, 404, 'NOT_FOUND_ERROR');
  }
}

export class RateLimitError extends AppError {
  constructor(message: string = 'Too many requests') {
    super(message, 429, 'RATE_LIMIT_ERROR');
  }
}

export function handleApiError(error: unknown, requestId?: string): NextResponse {
  const correlationId = requestId ?? getRequestId();
  const headers = new Headers();
  if (correlationId) {
    headers.set('X-Request-ID', correlationId);
  }

  if (error instanceof AppError) {
    logger.warn(
      {
        event: 'api.app_error',
        code: error.code,
        statusCode: error.statusCode,
        message: error.message,
      },
      error.message
    );
    if (error.statusCode >= 500) {
      captureServerException(error, { statusCode: error.statusCode });
    }
    return NextResponse.json(
      {
        success: false,
        error: error.message,
        ...(correlationId ? { requestId: correlationId } : {}),
      },
      { status: error.statusCode, headers }
    );
  }

  captureServerException(error, { statusCode: 500 });
  logger.error({ event: 'api.unhandled_error', err: error }, 'Unhandled API error');
  return NextResponse.json(
    {
      success: false,
      error: 'Internal server error',
      ...(correlationId ? { requestId: correlationId } : {}),
    },
    { status: 500, headers }
  );
}
