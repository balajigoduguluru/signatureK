import { describe, expect, it } from 'vitest';
import {
  parseGoogleDriveUrl,
  scanUploadedFile,
  verifyGoogleDriveLink,
} from '@/lib/security/uploadScanner';

describe('Upload Scanner & Google Drive Verification Pipeline', () => {
  it('accepts valid JPEG binary matching magic bytes and computes sha256', async () => {
    const jpegBytes = Uint8Array.from([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46,
    ]);

    const result = await scanUploadedFile({
      filename: '../../folder/wedding_001.jpg',
      claimedMime: 'image/jpeg',
      buffer: jpegBytes,
    });

    expect(result.clean).toBe(true);
    expect(result.verdict).toBe('clean');
    expect(result.filename).toBe('wedding_001.jpg');
    expect(result.detectedMime).toBe('image/jpeg');
    expect(result.sha256).toHaveLength(64);
  });

  it('rejects spoofed extensions, executable magic bytes, and SVG-as-PNG payloads', async () => {
    // Windows PE binary disguised as .jpg
    const exeSpoof = Uint8Array.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00]);
    const exeResult = await scanUploadedFile({
      filename: 'cover.jpg',
      claimedMime: 'image/jpeg',
      buffer: exeSpoof,
    });
    expect(exeResult.clean).toBe(false);
    expect(exeResult.verdict).toBe('rejected');

    // SVG script payload disguised as PNG
    const svgSpoof = new TextEncoder().encode('<svg onload="alert(1)"></svg>');
    const svgResult = await scanUploadedFile({
      filename: 'album.png',
      claimedMime: 'image/png',
      buffer: svgSpoof,
    });
    expect(svgResult.clean).toBe(false);
    expect(svgResult.findings.some((f) => f.includes('SVG'))).toBe(true);
  });

  it('quarantines files matching EICAR or custom malware scan hooks', async () => {
    const pngHeader = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    const eicar = new TextEncoder().encode(
      'X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*'
    );
    const infectedPng = Uint8Array.from([...pngHeader, ...eicar]);

    const result = await scanUploadedFile({
      filename: 'proof.png',
      claimedMime: 'image/png',
      buffer: infectedPng,
    });

    expect(result.clean).toBe(false);
    expect(result.verdict).toBe('quarantined');
  });

  it('validates Google Drive URLs strictly and probes metadata without SSRF risk', async () => {
    expect(parseGoogleDriveUrl('http://drive.google.com/drive/folders/1234567890').valid).toBe(
      false
    );
    expect(parseGoogleDriveUrl('https://evil.example.com/drive/folders/1234567890').valid).toBe(
      false
    );
    expect(parseGoogleDriveUrl('https://127.0.0.1/drive/folders/1234567890').valid).toBe(
      false
    );

    const parsed = parseGoogleDriveUrl(
      'https://drive.google.com/drive/u/0/folders/1AbCdEfGhIjKlMnOpQr?usp=sharing'
    );
    expect(parsed.valid).toBe(true);
    expect(parsed.resourceType).toBe('folder');
    expect(parsed.normalizedUrl).toBe(
      'https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQr'
    );

    const publicCheck = await verifyGoogleDriveLink(
      'https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQr',
      {
        fetcher: async () => new Response(null, { status: 200 }),
      }
    );
    expect(publicCheck.valid).toBe(true);
    expect(publicCheck.accessible).toBe(true);
    expect(publicCheck.visibility).toBe('public_or_link_shared');

    const restrictedCheck = await verifyGoogleDriveLink(
      'https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQr',
      {
        fetcher: async () =>
          new Response(null, {
            status: 302,
            headers: { location: 'https://accounts.google.com/ServiceLogin' },
          }),
      }
    );
    expect(restrictedCheck.valid).toBe(true);
    expect(restrictedCheck.accessible).toBe(false);
    expect(restrictedCheck.visibility).toBe('restricted');
  });
});
