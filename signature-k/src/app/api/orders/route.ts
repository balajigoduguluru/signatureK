import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import { requireRole } from '@/lib/auth/serverAuth';
import { verifyGoogleDriveLink } from '@/lib/security/uploadScanner';
import { createClient } from '@/lib/supabase/server';
import { ValidationError } from '@/lib/utils/errors';
import { createOrderSchema, validateBody } from '@/lib/utils/validation';
import { generateOrderCode } from '@/lib/utils/order-code';

export const POST = withApiHandler(
  async (request: NextRequest) => {
    const actor = await requireRole('client', ['orders:create'], request);
    const supabase = await createClient();

    const body = await request.json();
    const validated = validateBody(createOrderSchema, body);

    // Run SSRF-safe Google Drive URL & metadata accessibility verification
    const driveCheck = await verifyGoogleDriveLink(validated.drive_link);
    if (!driveCheck.valid || !driveCheck.normalizedUrl) {
      throw new ValidationError(
        driveCheck.reason ?? 'Invalid Google Drive folder or file link'
      );
    }

    const { data: lastOrder } = await supabase
      .from('orders')
      .select('order_code')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    const orderCode = generateOrderCode(lastOrder?.order_code || null);

    const { data, error } = await supabase
      .from('orders')
      .insert({
        order_code: orderCode,
        photographer_id: actor.id,
        status: 'awaiting_design',
        revisions_included:
          validated.design_tier === 'premium'
            ? 12
            : validated.design_tier === 'standard'
              ? 8
              : 5,
        ...validated,
        drive_link: driveCheck.normalizedUrl,
        drive_access_ok: driveCheck.accessible,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return NextResponse.json({
      success: true,
      data,
      driveVerification: {
        accessible: driveCheck.accessible,
        visibility: driveCheck.visibility,
        resourceType: driveCheck.resourceType,
      },
    });
  },
  { routeName: 'orders.create' }
);

export const GET = withApiHandler(
  async (request: NextRequest) => {
    const actor = await requireRole('client', ['orders:read:own'], request);
    const supabase = await createClient();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    let query = supabase
      .from('orders')
      .select('*')
      .eq('photographer_id', actor.id)
      .order('created_at', { ascending: false });
    if (status) query = query.eq('status', status);

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data });
  },
  { routeName: 'orders.list' }
);
