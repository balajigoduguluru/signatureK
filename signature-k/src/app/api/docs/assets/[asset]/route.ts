import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import swaggerUiDist from 'swagger-ui-dist';
import { withApiHandler } from '@/lib/api/handler';
import { NotFoundError } from '@/lib/utils/errors';

const ALLOWED_ASSETS: Record<string, { contentType: string }> = {
  'swagger-ui.css': { contentType: 'text/css; charset=utf-8' },
  'swagger-ui-bundle.js': {
    contentType: 'application/javascript; charset=utf-8',
  },
  'swagger-ui-standalone-preset.js': {
    contentType: 'application/javascript; charset=utf-8',
  },
};

const SWAGGER_INIT_JS = `
window.addEventListener('DOMContentLoaded', function () {
  window.ui = SwaggerUIBundle({
    url: '/api/openapi.json',
    dom_id: '#swagger-ui',
    deepLinking: true,
    presets: [
      SwaggerUIBundle.presets.apis,
      SwaggerUIStandalonePreset
    ],
    plugins: [
      SwaggerUIBundle.plugins.DownloadUrl
    ],
    layout: 'StandaloneLayout',
    persistAuthorization: true,
    tryItOutEnabled: true,
    displayRequestDuration: true,
    filter: true
  });
});
`.trim();

export const GET = withApiHandler<{ asset: string }>(
  async (_request: NextRequest, { params }) => {
    const { asset } = await params;

    if (asset === 'swagger-init.js') {
      return new NextResponse(SWAGGER_INIT_JS, {
        status: 200,
        headers: {
          'Content-Type': 'application/javascript; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
        },
      });
    }

    const meta = ALLOWED_ASSETS[asset];
    if (!meta) {
      throw new NotFoundError('Requested Swagger asset not found');
    }

    const assetPath = path.join(swaggerUiDist.getAbsoluteFSPath(), asset);
    const content = await readFile(assetPath);

    return new NextResponse(new Uint8Array(content), {
      status: 200,
      headers: {
        'Content-Type': meta.contentType,
        'Cache-Control': 'public, max-age=86400, immutable',
      },
    });
  },
  { routeName: 'docs.swagger_assets', rateLimit: false }
);
