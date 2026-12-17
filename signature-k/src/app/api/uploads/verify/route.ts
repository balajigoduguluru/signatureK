import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import {
  scanUploadedFile,
  verifyGoogleDriveLink,
} from '@/lib/security/uploadScanner';
import { ValidationError } from '@/lib/utils/errors';
import { driveVerifySchema, validateBody } from '@/lib/utils/validation';

export const POST = withApiHandler(
  async (request: NextRequest) => {
    const contentType = request.headers.get('content-type') ?? '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file');

      if (!(file instanceof File)) {
        throw new ValidationError('A valid file field is required');
      }

      const arrayBuffer = await file.arrayBuffer();
      const scanResult = await scanUploadedFile({
        filename: file.name,
        claimedMime: file.type,
        buffer: new Uint8Array(arrayBuffer),
      });

      const status = scanResult.clean ? 200 : 422;
      return NextResponse.json(
        {
          success: scanResult.clean,
          data: scanResult,
          ...(scanResult.clean
            ? {}
            : { error: scanResult.findings.join('; ') }),
        },
        { status }
      );
    }

    const body = await request.json();
    const { drive_link } = validateBody(driveVerifySchema, body);
    const result = await verifyGoogleDriveLink(drive_link);

    if (!result.valid) {
      throw new ValidationError(result.reason ?? 'Invalid Google Drive URL');
    }

    return NextResponse.json({
      success: true,
      data: result,
    });
  },
  {
    routeName: 'uploads.verify',
    requiredRole: 'client',
    requiredPermissions: ['uploads:verify'],
  }
);
