import { createHash } from 'node:crypto';
import { logger } from '@/lib/observability/logger';

export const DEFAULT_MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB

export type AllowedUploadMime =
  | 'image/jpeg'
  | 'image/png'
  | 'image/webp'
  | 'image/tiff'
  | 'image/vnd.adobe.photoshop'
  | 'application/pdf'
  | 'application/zip';

export interface MalwareScanHookContext {
  filename: string;
  byteLength: number;
  sha256: string;
  detectedMime: AllowedUploadMime;
  buffer: Uint8Array;
}

export interface MalwareScanHookResult {
  hook: string;
  status: 'clean' | 'infected' | 'error';
  detail?: string;
}

export type MalwareScanHook = (
  ctx: MalwareScanHookContext
) => Promise<MalwareScanHookResult> | MalwareScanHookResult;

export interface UploadScanResult {
  clean: boolean;
  verdict: 'clean' | 'quarantined' | 'rejected';
  filename: string;
  byteLength: number;
  sha256: string;
  claimedMime: string | null;
  detectedMime: AllowedUploadMime | null;
  findings: string[];
  hookResults: MalwareScanHookResult[];
}

export interface DriveVerificationResult {
  valid: boolean;
  accessible: boolean;
  provider: 'google_drive' | 'google_docs';
  resourceType: 'folder' | 'file' | 'document' | 'unknown';
  resourceId: string | null;
  normalizedUrl: string | null;
  visibility: 'public_or_link_shared' | 'restricted' | 'not_found' | 'unverified';
  metadata?: {
    name?: string;
    mimeType?: string;
    sizeBytes?: number;
    trashed?: boolean;
  };
  reason?: string;
}

interface MagicSignatureRule {
  mime: AllowedUploadMime;
  extensions: readonly string[];
  match: (bytes: Uint8Array) => boolean;
}

const MAGIC_SIGNATURES: readonly MagicSignatureRule[] = [
  {
    mime: 'image/jpeg',
    extensions: ['.jpg', '.jpeg'],
    match: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    mime: 'image/png',
    extensions: ['.png'],
    match: (b) =>
      b.length >= 8 &&
      b[0] === 0x89 &&
      b[1] === 0x50 &&
      b[2] === 0x4e &&
      b[3] === 0x47 &&
      b[4] === 0x0d &&
      b[5] === 0x0a &&
      b[6] === 0x1a &&
      b[7] === 0x0a,
  },
  {
    mime: 'image/webp',
    extensions: ['.webp'],
    match: (b) =>
      b.length >= 12 &&
      b[0] === 0x52 &&
      b[1] === 0x49 &&
      b[2] === 0x46 &&
      b[3] === 0x46 &&
      b[8] === 0x57 &&
      b[9] === 0x45 &&
      b[10] === 0x42 &&
      b[11] === 0x50,
  },
  {
    mime: 'image/tiff',
    extensions: ['.tif', '.tiff', '.dng', '.cr2', '.nef', '.arw'],
    match: (b) =>
      b.length >= 4 &&
      ((b[0] === 0x49 && b[1] === 0x49 && b[2] === 0x2a && b[3] === 0x00) ||
        (b[0] === 0x4d && b[1] === 0x4d && b[2] === 0x00 && b[3] === 0x2a)),
  },
  {
    mime: 'image/vnd.adobe.photoshop',
    extensions: ['.psd'],
    match: (b) =>
      b.length >= 4 &&
      b[0] === 0x38 &&
      b[1] === 0x42 &&
      b[2] === 0x50 &&
      b[3] === 0x53,
  },
  {
    mime: 'application/pdf',
    extensions: ['.pdf'],
    match: (b) =>
      b.length >= 5 &&
      b[0] === 0x25 &&
      b[1] === 0x50 &&
      b[2] === 0x44 &&
      b[3] === 0x46 &&
      b[4] === 0x2d,
  },
  {
    mime: 'application/zip',
    extensions: ['.zip'],
    match: (b) =>
      b.length >= 4 &&
      b[0] === 0x50 &&
      b[1] === 0x4b &&
      b[2] === 0x03 &&
      b[3] === 0x04,
  },
];

const EXECUTABLE_OR_ACTIVE_REGEX =
  /\.(exe|dll|bat|cmd|sh|bash|ps1|js|mjs|cjs|php|py|rb|pl|scr|vbs|hta|msi|jar)$/i;
const DOUBLE_EXECUTABLE_EXTENSION_REGEX =
  /\.(exe|dll|bat|cmd|sh|ps1|js|php|scr|vbs)\.[a-z0-9]{2,5}$/i;

const EICAR_SIGNATURE =
  'X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*';

const registeredHooks: MalwareScanHook[] = [];

export function registerMalwareScanHook(hook: MalwareScanHook): () => void {
  registeredHooks.push(hook);
  return () => {
    const idx = registeredHooks.indexOf(hook);
    if (idx >= 0) registeredHooks.splice(idx, 1);
  };
}

export function sanitizeUploadFilename(rawName: string): string {
  const base = rawName.split(/[/\\]/).pop() ?? 'upload.bin';
  const cleaned = base
    .replace(/[\x00-\x1f\x7f]/g, '')
    .replace(/[^A-Za-z0-9._-]/g, '_')
    .replace(/^\.+/, '');
  return cleaned || 'upload.bin';
}

export function detectDangerousMagicBytes(bytes: Uint8Array): string | null {
  if (bytes.length < 2) return null;

  // ELF executable
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x7f &&
    bytes[1] === 0x45 &&
    bytes[2] === 0x4c &&
    bytes[3] === 0x46
  ) {
    return 'Executable ELF binary signature detected';
  }

  // Windows PE / DOS MZ executable
  if (bytes[0] === 0x4d && bytes[1] === 0x5a) {
    return 'Executable PE/MZ binary signature detected';
  }

  // Unix script shebang (#!)
  if (bytes[0] === 0x23 && bytes[1] === 0x21) {
    return 'Shell script shebang signature detected';
  }

  // Active XML / HTML / SVG snippet masquerading as raster media
  const headText = Buffer.from(bytes.subarray(0, 512))
    .toString('utf8')
    .trimStart()
    .toLowerCase();
  if (
    headText.startsWith('<script') ||
    headText.startsWith('<svg') ||
    headText.startsWith('<!doctype html') ||
    headText.startsWith('<html') ||
    headText.startsWith('<?xml')
  ) {
    return 'Disguised XML/HTML/SVG active markup payload rejected';
  }

  return null;
}

export function detectMimeFromMagicBytes(
  bytes: Uint8Array
): AllowedUploadMime | null {
  for (const rule of MAGIC_SIGNATURES) {
    if (rule.match(bytes)) {
      return rule.mime;
    }
  }
  return null;
}

function heuristicMalwareHook(ctx: MalwareScanHookContext): MalwareScanHookResult {
  const sample = Buffer.from(
    ctx.buffer.subarray(0, Math.min(ctx.buffer.length, 256 * 1024))
  ).toString('latin1');

  if (sample.includes(EICAR_SIGNATURE)) {
    return {
      hook: 'heuristic-signature',
      status: 'infected',
      detail: 'EICAR test malware signature detected',
    };
  }

  if (
    ctx.detectedMime !== 'application/pdf' &&
    (/<script[\s>]/i.test(sample) ||
      /javascript:/i.test(sample) ||
      /\bon(?:load|error|mouseover)\s*=/i.test(sample))
  ) {
    return {
      hook: 'heuristic-signature',
      status: 'infected',
      detail: 'Embedded HTML/script polyglot payload detected inside asset',
    };
  }

  if (
    ctx.detectedMime === 'application/pdf' &&
    /\/(?:JavaScript|JS|Launch|OpenAction)\b/.test(sample)
  ) {
    return {
      hook: 'heuristic-signature',
      status: 'infected',
      detail: 'Active JavaScript/Launch action detected inside PDF document',
    };
  }

  return {
    hook: 'heuristic-signature',
    status: 'clean',
  };
}

async function externalWebhookMalwareHook(
  ctx: MalwareScanHookContext
): Promise<MalwareScanHookResult> {
  const scannerUrl = process.env.MALWARE_SCANNER_WEBHOOK_URL?.trim();
  if (!scannerUrl) {
    return {
      hook: 'external-av-webhook',
      status: 'clean',
      detail: 'Skipped (MALWARE_SCANNER_WEBHOOK_URL not configured)',
    };
  }

  try {
    const response = await fetch(scannerUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-File-Sha256': ctx.sha256,
      },
      body: JSON.stringify({
        filename: ctx.filename,
        mimeType: ctx.detectedMime,
        byteLength: ctx.byteLength,
        sha256: ctx.sha256,
      }),
      signal: AbortSignal.timeout(5_000),
    });

    if (!response.ok) {
      return {
        hook: 'external-av-webhook',
        status: 'error',
        detail: `External scanner returned HTTP ${response.status}`,
      };
    }

    const body = (await response.json()) as {
      clean?: boolean;
      verdict?: string;
      detail?: string;
    };

    if (body.clean === false || body.verdict === 'infected') {
      return {
        hook: 'external-av-webhook',
        status: 'infected',
        detail: body.detail ?? 'Flagged by external malware scanner',
      };
    }

    return {
      hook: 'external-av-webhook',
      status: 'clean',
    };
  } catch (err) {
    return {
      hook: 'external-av-webhook',
      status: 'error',
      detail: err instanceof Error ? err.message : 'Scanner request failed',
    };
  }
}

export interface ScanUploadOptions {
  filename: string;
  claimedMime?: string | null;
  buffer: Uint8Array;
  maxBytes?: number;
  allowedMimes?: readonly AllowedUploadMime[];
  extraHooks?: readonly MalwareScanHook[];
}

export async function scanUploadedFile(
  options: ScanUploadOptions
): Promise<UploadScanResult> {
  const filename = sanitizeUploadFilename(options.filename);
  const claimedMime = options.claimedMime?.trim().toLowerCase() || null;
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_UPLOAD_BYTES;
  const byteLength = options.buffer.byteLength;
  const sha256 = createHash('sha256').update(options.buffer).digest('hex');
  const findings: string[] = [];

  if (byteLength === 0) {
    findings.push('Uploaded file is empty');
  } else if (byteLength > maxBytes) {
    findings.push(`File size (${byteLength} bytes) exceeds limit of ${maxBytes} bytes`);
  }

  if (
    EXECUTABLE_OR_ACTIVE_REGEX.test(filename) ||
    DOUBLE_EXECUTABLE_EXTENSION_REGEX.test(filename)
  ) {
    findings.push('Executable or scripted filename extension is prohibited');
  }

  const dangerousMagic = detectDangerousMagicBytes(options.buffer);
  if (dangerousMagic) {
    findings.push(dangerousMagic);
  }

  const detectedMime = detectMimeFromMagicBytes(options.buffer);
  if (!detectedMime) {
    findings.push(
      'Unrecognized or disallowed binary signature (magic bytes do not match supported studio media formats)'
    );
  } else {
    if (
      options.allowedMimes &&
      !options.allowedMimes.includes(detectedMime)
    ) {
      findings.push(`Detected MIME type ${detectedMime} is not permitted for this upload`);
    }

    const rule = MAGIC_SIGNATURES.find((r) => r.mime === detectedMime);
    const dotIdx = filename.lastIndexOf('.');
    const ext = dotIdx >= 0 ? filename.slice(dotIdx).toLowerCase() : '';
    if (rule && ext && !rule.extensions.includes(ext)) {
      findings.push(
        `File extension "${ext}" does not match binary magic signature (${detectedMime})`
      );
    }

    if (
      claimedMime &&
      claimedMime !== 'application/octet-stream' &&
      claimedMime !== detectedMime
    ) {
      findings.push(
        `Claimed Content-Type (${claimedMime}) mismatches verified magic-byte MIME (${detectedMime})`
      );
    }
  }

  if (findings.length > 0 || !detectedMime) {
    logger.warn(
      {
        event: 'security.upload_rejected',
        filename,
        detectedMime,
        claimedMime,
        sha256,
        findings,
      },
      'Upload rejected by magic-byte validation'
    );
    return {
      clean: false,
      verdict: 'rejected',
      filename,
      byteLength,
      sha256,
      claimedMime,
      detectedMime,
      findings,
      hookResults: [],
    };
  }

  const hooks: MalwareScanHook[] = [
    heuristicMalwareHook,
    externalWebhookMalwareHook,
    ...registeredHooks,
    ...(options.extraHooks ?? []),
  ];

  const ctx: MalwareScanHookContext = {
    filename,
    byteLength,
    sha256,
    detectedMime,
    buffer: options.buffer,
  };

  const hookResults: MalwareScanHookResult[] = [];
  for (const hook of hooks) {
    const res = await hook(ctx);
    hookResults.push(res);
    if (res.status === 'infected') {
      findings.push(res.detail ?? `Malware detected by ${res.hook}`);
    } else if (res.status === 'error') {
      findings.push(res.detail ?? `Scan failure in ${res.hook}`);
    }
  }

  const hasInfected = hookResults.some((h) => h.status === 'infected');
  const hasError = hookResults.some((h) => h.status === 'error');
  const clean = !hasInfected && !hasError;

  if (!clean) {
    logger.warn(
      {
        event: hasInfected ? 'security.malware_detected' : 'security.scan_error',
        filename,
        sha256,
        findings,
      },
      'Upload failed malware scan hooks'
    );
  }

  return {
    clean,
    verdict: hasInfected ? 'quarantined' : hasError ? 'rejected' : 'clean',
    filename,
    byteLength,
    sha256,
    claimedMime,
    detectedMime,
    findings,
    hookResults,
  };
}

const DRIVE_ALLOWED_HOSTS = new Set(['drive.google.com', 'docs.google.com']);
const DRIVE_ID_REGEX = /^[A-Za-z0-9_-]{10,128}$/;

export function parseGoogleDriveUrl(rawUrl: string): {
  valid: boolean;
  provider: 'google_drive' | 'google_docs';
  resourceType: 'folder' | 'file' | 'document' | 'unknown';
  resourceId: string | null;
  normalizedUrl: string | null;
  reason?: string;
} {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return {
      valid: false,
      provider: 'google_drive',
      resourceType: 'unknown',
      resourceId: null,
      normalizedUrl: null,
      reason: 'Malformed URL',
    };
  }

  if (parsed.protocol !== 'https:') {
    return {
      valid: false,
      provider: 'google_drive',
      resourceType: 'unknown',
      resourceId: null,
      normalizedUrl: null,
      reason: 'Only HTTPS Google Drive URLs are allowed',
    };
  }

  if (parsed.username || parsed.password || parsed.port) {
    return {
      valid: false,
      provider: 'google_drive',
      resourceType: 'unknown',
      resourceId: null,
      normalizedUrl: null,
      reason: 'URL credentials and custom ports are prohibited',
    };
  }

  const hostname = parsed.hostname.toLowerCase();
  if (!DRIVE_ALLOWED_HOSTS.has(hostname)) {
    return {
      valid: false,
      provider: 'google_drive',
      resourceType: 'unknown',
      resourceId: null,
      normalizedUrl: null,
      reason: 'URL host must be drive.google.com or docs.google.com',
    };
  }

  const provider = hostname === 'docs.google.com' ? 'google_docs' : 'google_drive';
  const path = parsed.pathname;

  const folderMatch = path.match(/^\/drive\/(?:u\/\d+\/)?folders\/([A-Za-z0-9_-]+)/);
  if (folderMatch && DRIVE_ID_REGEX.test(folderMatch[1])) {
    const id = folderMatch[1];
    return {
      valid: true,
      provider,
      resourceType: 'folder',
      resourceId: id,
      normalizedUrl: `https://drive.google.com/drive/folders/${id}`,
    };
  }

  const fileMatch = path.match(/^\/file\/d\/([A-Za-z0-9_-]+)/);
  if (fileMatch && DRIVE_ID_REGEX.test(fileMatch[1])) {
    const id = fileMatch[1];
    return {
      valid: true,
      provider,
      resourceType: 'file',
      resourceId: id,
      normalizedUrl: `https://drive.google.com/file/d/${id}/view`,
    };
  }

  const docsMatch = path.match(
    /^\/(?:document|spreadsheets|presentation)\/d\/([A-Za-z0-9_-]+)/
  );
  if (docsMatch && DRIVE_ID_REGEX.test(docsMatch[1])) {
    const id = docsMatch[1];
    return {
      valid: true,
      provider: 'google_docs',
      resourceType: 'document',
      resourceId: id,
      normalizedUrl: `https://docs.google.com${path}`,
    };
  }

  const openId = parsed.searchParams.get('id');
  if (openId && DRIVE_ID_REGEX.test(openId)) {
    return {
      valid: true,
      provider,
      resourceType: 'file',
      resourceId: openId,
      normalizedUrl: `https://drive.google.com/open?id=${openId}`,
    };
  }

  return {
    valid: false,
    provider,
    resourceType: 'unknown',
    resourceId: null,
    normalizedUrl: null,
    reason: 'Could not extract a valid Google Drive folder or file ID',
  };
}

export interface VerifyDriveLinkOptions {
  fetcher?: typeof fetch;
  checkRemote?: boolean;
}

export async function verifyGoogleDriveLink(
  rawUrl: string,
  options: VerifyDriveLinkOptions = {}
): Promise<DriveVerificationResult> {
  const parsed = parseGoogleDriveUrl(rawUrl);
  if (!parsed.valid || !parsed.normalizedUrl) {
    return {
      valid: false,
      accessible: false,
      provider: parsed.provider,
      resourceType: parsed.resourceType,
      resourceId: null,
      normalizedUrl: null,
      visibility: 'unverified',
      reason: parsed.reason,
    };
  }

  if (options.checkRemote === false) {
    return {
      valid: true,
      accessible: true,
      provider: parsed.provider,
      resourceType: parsed.resourceType,
      resourceId: parsed.resourceId,
      normalizedUrl: parsed.normalizedUrl,
      visibility: 'unverified',
    };
  }

  const fetchImpl = options.fetcher ?? fetch;
  const apiKey = process.env.GOOGLE_DRIVE_API_KEY?.trim();

  try {
    if (apiKey && parsed.resourceId) {
      const apiUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
        parsed.resourceId
      )}?fields=id,name,mimeType,size,trashed&supportsAllDrives=true&key=${encodeURIComponent(
        apiKey
      )}`;

      const apiRes = await fetchImpl(apiUrl, {
        method: 'GET',
        signal: AbortSignal.timeout(4_000),
      });

      if (apiRes.status === 404) {
        return {
          valid: true,
          accessible: false,
          provider: parsed.provider,
          resourceType: parsed.resourceType,
          resourceId: parsed.resourceId,
          normalizedUrl: parsed.normalizedUrl,
          visibility: 'not_found',
          reason: 'Google Drive resource not found or not shared publicly',
        };
      }

      if (apiRes.status === 401 || apiRes.status === 403) {
        return {
          valid: true,
          accessible: false,
          provider: parsed.provider,
          resourceType: parsed.resourceType,
          resourceId: parsed.resourceId,
          normalizedUrl: parsed.normalizedUrl,
          visibility: 'restricted',
          reason: "Sharing is restricted. Set sharing to 'Anyone with the link can view'.",
        };
      }

      if (apiRes.ok) {
        const meta = (await apiRes.json()) as {
          name?: string;
          mimeType?: string;
          size?: string;
          trashed?: boolean;
        };
        const accessible = meta.trashed !== true;
        return {
          valid: true,
          accessible,
          provider: parsed.provider,
          resourceType: parsed.resourceType,
          resourceId: parsed.resourceId,
          normalizedUrl: parsed.normalizedUrl,
          visibility: accessible ? 'public_or_link_shared' : 'not_found',
          metadata: {
            name: meta.name,
            mimeType: meta.mimeType,
            sizeBytes: meta.size ? Number(meta.size) : undefined,
            trashed: Boolean(meta.trashed),
          },
          reason: accessible ? undefined : 'Target folder/file is in trash',
        };
      }
    }

    // Fallback allowlisted metadata HEAD probe against normalized drive.google.com URL
    const probeRes = await fetchImpl(parsed.normalizedUrl, {
      method: 'HEAD',
      redirect: 'manual',
      signal: AbortSignal.timeout(4_000),
    });

    const location = probeRes.headers.get('location') ?? '';
    if (
      probeRes.status === 401 ||
      probeRes.status === 403 ||
      location.includes('accounts.google.com')
    ) {
      return {
        valid: true,
        accessible: false,
        provider: parsed.provider,
        resourceType: parsed.resourceType,
        resourceId: parsed.resourceId,
        normalizedUrl: parsed.normalizedUrl,
        visibility: 'restricted',
        reason: "Access requires sign-in. Update sharing to 'Anyone with the link'.",
      };
    }

    if (probeRes.status === 404) {
      return {
        valid: true,
        accessible: false,
        provider: parsed.provider,
        resourceType: parsed.resourceType,
        resourceId: parsed.resourceId,
        normalizedUrl: parsed.normalizedUrl,
        visibility: 'not_found',
        reason: 'Google Drive link returned 404 Not Found',
      };
    }

    if (probeRes.status >= 200 && probeRes.status < 400) {
      return {
        valid: true,
        accessible: true,
        provider: parsed.provider,
        resourceType: parsed.resourceType,
        resourceId: parsed.resourceId,
        normalizedUrl: parsed.normalizedUrl,
        visibility: 'public_or_link_shared',
      };
    }

    return {
      valid: true,
      accessible: false,
      provider: parsed.provider,
      resourceType: parsed.resourceType,
      resourceId: parsed.resourceId,
      normalizedUrl: parsed.normalizedUrl,
      visibility: 'unverified',
      reason: `Drive verification returned HTTP ${probeRes.status}`,
    };
  } catch (err) {
    logger.warn(
      {
        event: 'upload.drive_probe_failed',
        resourceId: parsed.resourceId,
        error: err instanceof Error ? err.message : 'probe failed',
      },
      'Google Drive metadata check could not complete'
    );
    return {
      valid: true,
      accessible: false,
      provider: parsed.provider,
      resourceType: parsed.resourceType,
      resourceId: parsed.resourceId,
      normalizedUrl: parsed.normalizedUrl,
      visibility: 'unverified',
      reason: 'Could not reach Google Drive metadata check within timeout',
    };
  }
}
