import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import { createClient } from '@/lib/supabase/server';
import { createEnquirySchema, validateBody } from '@/lib/utils/validation';

export const POST = withApiHandler(
  async (request: NextRequest) => {
    const supabase = await createClient();
    const body = await request.json();
    const validated = validateBody(createEnquirySchema, body);

    const { data, error } = await supabase
      .from('enquiries')
      .insert(validated)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data }, { status: 201 });
  },
  { rateLimit: 'enquiry', routeName: 'enquiries.create' }
);
