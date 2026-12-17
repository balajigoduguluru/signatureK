import pino, { type DestinationStream, type Logger } from 'pino';
import { getRequestContext } from './context';

export const REDACTED_PATHS: string[] = [
  'password',
  '*.password',
  '*.*.password',
  'newPassword',
  '*.newPassword',
  'currentPassword',
  '*.currentPassword',
  'token',
  '*.token',
  '*.*.token',
  'accessToken',
  '*.accessToken',
  'refreshToken',
  '*.refreshToken',
  'idToken',
  '*.idToken',
  'secret',
  '*.secret',
  'sessionSecret',
  '*.sessionSecret',
  'apiKey',
  '*.apiKey',
  'authorization',
  '*.authorization',
  'cookie',
  '*.cookie',
  'set-cookie',
  '*.set-cookie',
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["x-api-key"]',
  'res.headers["set-cookie"]',
  'headers.authorization',
  'headers.cookie',
  'headers["set-cookie"]',
  'email',
  '*.email',
  '*.*.email',
  'phone',
  '*.phone',
  '*.*.phone',
  'drive_link',
  '*.drive_link',
  'sk_access_token',
  'sk_refresh_token',
];

export function createLogger(
  destination?: DestinationStream,
  levelOverride?: string
): Logger {
  const level =
    levelOverride ??
    process.env.LOG_LEVEL ??
    (process.env.NODE_ENV === 'test' ? 'silent' : 'info');

  const options: pino.LoggerOptions = {
    level,
    base: {
      service: 'signature-k-api',
      env: process.env.NODE_ENV ?? 'development',
    },
    timestamp: pino.stdTimeFunctions.isoTime,
    formatters: {
      level(label) {
        return { level: label };
      },
    },
    redact: {
      paths: REDACTED_PATHS,
      censor: '[REDACTED]',
    },
    mixin() {
      const ctx = getRequestContext();
      if (!ctx) return {};
      return {
        requestId: ctx.requestId,
        method: ctx.method,
        path: ctx.path,
        ...(ctx.userId ? { userId: ctx.userId } : {}),
      };
    },
    serializers: {
      err: pino.stdSerializers.err,
      error: pino.stdSerializers.err,
    },
  };

  return destination ? pino(options, destination) : pino(options);
}

const globalForLogger = globalThis as typeof globalThis & {
  __skLogger?: Logger;
};

export const logger: Logger = globalForLogger.__skLogger ?? createLogger();

if (!globalForLogger.__skLogger) {
  globalForLogger.__skLogger = logger;
}
