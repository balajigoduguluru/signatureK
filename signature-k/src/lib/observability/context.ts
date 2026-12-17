import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';

export interface RequestContext {
  requestId: string;
  method: string;
  path: string;
  ip: string;
  userId?: string;
  startTime: number;
}

const REQUEST_ID_HEADER = 'x-request-id';
const SAFE_REQUEST_ID_REGEX = /^[A-Za-z0-9._:-]{8,128}$/;

const globalForContext = globalThis as typeof globalThis & {
  __skRequestContextStorage?: AsyncLocalStorage<RequestContext>;
};

const requestContextStorage =
  globalForContext.__skRequestContextStorage ??
  new AsyncLocalStorage<RequestContext>();

if (!globalForContext.__skRequestContextStorage) {
  globalForContext.__skRequestContextStorage = requestContextStorage;
}

export function resolveRequestId(headers?: Headers | null): string {
  const incoming = headers?.get(REQUEST_ID_HEADER)?.trim();
  if (incoming && SAFE_REQUEST_ID_REGEX.test(incoming)) {
    return incoming;
  }
  return randomUUID();
}

export function runWithRequestContext<T>(
  context: RequestContext,
  fn: () => T
): T {
  return requestContextStorage.run(context, fn);
}

export function getRequestContext(): RequestContext | undefined {
  return requestContextStorage.getStore();
}

export function getRequestId(): string | undefined {
  return requestContextStorage.getStore()?.requestId;
}

export function setRequestUserId(userId: string): void {
  const store = requestContextStorage.getStore();
  if (store) {
    store.userId = userId;
  }
}
