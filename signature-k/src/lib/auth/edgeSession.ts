import type { NextRequest } from 'next/server';

const ACCESS_COOKIE_NAME = 'sk_access_token';
const TOKEN_ISSUER = 'signature-k';

export interface EdgeSessionPayload {
  sub: string;
  role: string;
  email: string;
  sid: string;
  typ: string;
  iss: string;
  exp: number;
}

function base64UrlToUint8Array(input: string): Uint8Array {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4;
  const padded = pad ? normalized + '='.repeat(4 - pad) : normalized;
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Edge-runtime compatible verification for sk_access_token using Web Crypto.
 * When SESSION_SECRET is configured, validates the HMAC-SHA256 signature and expiration.
 */
export async function verifyEdgeAccessToken(
  request: NextRequest
): Promise<EdgeSessionPayload | null> {
  const secret = process.env.SESSION_SECRET?.trim();
  const token = request.cookies.get(ACCESS_COOKIE_NAME)?.value;
  if (!secret || !token) return null;

  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerSeg, payloadSeg, sigSeg] = parts;
  if (!headerSeg || !payloadSeg || !sigSeg) return null;

  try {
    const encoder = new TextEncoder();
    const keyHash = await crypto.subtle.digest(
      'SHA-256',
      encoder.encode(secret)
    );
    const hmacKey = await crypto.subtle.importKey(
      'raw',
      keyHash,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const signatureBytes = base64UrlToUint8Array(sigSeg);
    const verified = await crypto.subtle.verify(
      'HMAC',
      hmacKey,
      signatureBytes.buffer as ArrayBuffer,
      encoder.encode(`${headerSeg}.${payloadSeg}`)
    );
    if (!verified) return null;

    const payloadJson = new TextDecoder().decode(
      base64UrlToUint8Array(payloadSeg)
    );
    const payload = JSON.parse(payloadJson) as EdgeSessionPayload;

    if (
      payload.iss !== TOKEN_ISSUER ||
      payload.typ !== 'access' ||
      !payload.sub ||
      typeof payload.exp !== 'number'
    ) {
      return null;
    }

    if (payload.exp <= Math.floor(Date.now() / 1_000)) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}
