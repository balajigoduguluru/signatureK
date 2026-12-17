import { createHash, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import { getAuthenticatedActor } from '@/lib/auth/serverAuth';
import {
  createSupabaseRetentionStore,
  runMediaRetentionSweep,
} from '@/lib/retention/mediaRetention';
import { createAdminClient } from '@/lib/supabase/admin';
import { AuthenticationError } from '@/lib/utils/errors';

function verifyCronBearerToken(authHeader: string | null): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || !authHeader?.startsWith('Bearer ')) {
    return false;
  }

  const provided = authHeader.slice(7).trim();
  const expectedDigest = createHash('sha256').update(secret, 'utf8').digest();
  const providedDigest = createHash('sha256')
    .update(provided, 'utf8')
    .digest();

  return timingSafeEqual(expectedDigest, providedDigest);
}

async function handleCronRequest(request: NextRequest): Promise<NextResponse> {
  const isAuthorizedCron = verifyCronBearerToken(
    request.headers.get('authorization')
  );

  let actorType: 'cron' | 'admin' = 'cron';
  let actorId: string | null = 'daily-media-retention';

  if (!isAuthorizedCron) {
    const actor = await getAuthenticatedActor(request);
    if (!actor || actor.role !== 'superadmin') {
      throw new AuthenticationError(
        'Valid CRON_SECRET or superadmin authorization required'
      );
    }
    actorType = 'admin';
    actorId = actor.id;
  }

  const dryRun = request.nextUrl.searchParams.get('dryRun') === 'true';
  const store = createSupabaseRetentionStore(createAdminClient());
  const summary = await runMediaRetentionSweep(store, {
    dryRun,
    actorType,
    actorId,
  });

  return NextResponse.json({ success: true, data: summary }, { status: 200 });
}

export const GET = withApiHandler(handleCronRequest, {
  checkCsrf: false,
  rateLimit: 'api',
  routeName: 'cron.media_retention.get',
});

export const POST = withApiHandler(handleCronRequest, {
  checkCsrf: false,
  rateLimit: 'api',
  routeName: 'cron.media_retention.post',
});
