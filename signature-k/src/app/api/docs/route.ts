import { NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';

const SWAGGER_DOCS_HTML = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Signature K API Documentation — OpenAPI 3.1</title>
    <link rel="stylesheet" href="/api/docs/assets/swagger-ui.css" />
    <style>
      body {
        margin: 0;
        background: #0b0b0b;
        color: #f5f0e8;
        font-family: system-ui, -apple-system, sans-serif;
      }
      .sk-docs-banner {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 24px;
        background: #141414;
        border-bottom: 1px solid #2b251c;
      }
      .sk-docs-title {
        font-size: 16px;
        font-weight: 600;
        color: #d4af37;
        letter-spacing: 0.04em;
      }
      .sk-docs-spec-link {
        color: #f5f0e8;
        text-decoration: none;
        font-size: 13px;
        border: 1px solid #3c3324;
        padding: 6px 12px;
        border-radius: 6px;
      }
      .sk-docs-spec-link:hover {
        border-color: #d4af37;
        color: #d4af37;
      }
      #swagger-ui {
        background: #fafafa;
        min-height: calc(100vh - 54px);
      }
      .swagger-ui .topbar {
        display: none;
      }
    </style>
  </head>
  <body>
    <header class="sk-docs-banner">
      <div class="sk-docs-title">Signature K Studio API &mdash; OpenAPI 3.1</div>
      <a class="sk-docs-spec-link" href="/api/openapi.json" target="_blank" rel="noopener noreferrer">
        Download openapi.json
      </a>
    </header>
    <div id="swagger-ui"></div>
    <script src="/api/docs/assets/swagger-ui-bundle.js"></script>
    <script src="/api/docs/assets/swagger-ui-standalone-preset.js"></script>
    <script src="/api/docs/assets/swagger-init.js"></script>
  </body>
</html>`;

export const GET = withApiHandler(
  async () => {
    return new NextResponse(SWAGGER_DOCS_HTML, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=60',
      },
    });
  },
  { routeName: 'docs.swagger_ui' }
);
