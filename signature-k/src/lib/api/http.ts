// Shared typed fetch core for /api/* helpers.
// Unwraps the `{ success, data, error }` envelope and throws user-readable
// Errors, so callers only render loading/error/empty states. "use client" safe.

interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: string | null;
}

/** Reads a user-readable error message off a non-OK response body. */
export async function readApiError(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { error?: string | null };
    if (typeof body?.error === "string" && body.error.length > 0) {
      return body.error;
    }
  } catch {
    // Body wasn't JSON — fall through to the generic message.
  }
  return `Request failed (${res.status})`;
}

async function unwrap<T>(res: Response): Promise<T> {
  const body = (await res.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (!res.ok || !body?.success) {
    throw new Error(body?.error || (await readApiError(res)));
  }
  if (body.data === undefined) {
    throw new Error("The server returned an empty response. Please try again.");
  }
  return body.data;
}

/** Generic fetch that unwraps the envelope (GET, POST, PATCH, DELETE...). */
export async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const headers: HeadersInit = init?.body ? { "Content-Type": "application/json" } : {};
  return unwrap<T>(
    await fetch(url, {
      ...init,
      headers: {
        ...headers,
        ...(init?.headers ?? {}),
      },
      cache: "no-store",
    })
  );
}

/** GET that unwraps the envelope. */
export function apiGet<T>(url: string): Promise<T> {
  return apiFetch<T>(url);
}

/** POST/PATCH with an optional JSON body that unwraps the envelope. */
export function apiSend<T>(
  url: string,
  method: "POST" | "PATCH",
  body?: unknown
): Promise<T> {
  return apiFetch<T>(url, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
