import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { withApiHandler } from '@/lib/api/handler';
import { requireAdminActor } from '@/lib/auth/serverAuth';
import { createClient } from '@/lib/supabase/server';
import { NotFoundError } from '@/lib/utils/errors';
import { validateBody } from '@/lib/utils/validation';

const updateEnquirySchema = z.object({
  status: z.string().min(1).optional(),
  notes: z.string().optional().nullable(),
  name: z.string().min(1).optional(),
  email: z.string().email().optional().nullable(),
  phone: z.string().optional().nullable(),
  message: z.string().min(1).optional(),
});

export const PATCH = withApiHandler<{ id: string }>(
  async (request: NextRequest, { params }) => {
    const { id } = await params;
    await requireAdminActor(request);
    const supabase = await createClient();

    const body = await request.json();
    const validated = validateBody(updateEnquirySchema, body);
    const { data, error } = await supabase
      .from('enquiries')
      .update(validated)
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    if (!data) throw new NotFoundError();
    return NextResponse.json({ success: true, data });
  },
  { rateLimit: 'enquiry', routeName: 'admin.enquiries.update' }
);

export const DELETE = withApiHandler<{ id: string }>(
  async (request: NextRequest, { params }) => {
    const { id } = await params;
    await requireAdminActor(request);
    const supabase = await createClient();

    const { error } = await supabase.from('enquiries').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return NextResponse.json({
      success: true,
      data: { message: 'Deleted successfully' },
    });
  },
  { rateLimit: 'enquiry', routeName: 'admin.enquiries.delete' }
);
