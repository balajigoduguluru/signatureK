import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import { generateOpenApiSpec } from '@/lib/openapi/generator';

export const GET = withApiHandler(
  async (request: NextRequest) => {
    const origin = request.nextUrl?.origin;
    const spec = generateOpenApiSpec(origin);

    return NextResponse.json(spec, {
      status: 200,
      headers: {
        'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
      },
    });
  },
  { routeName: 'docs.openapi_spec' }
);
