import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { withApiHandler } from '@/lib/api/handler';
import { createClient } from '@/lib/supabase/server';
import { validateBody } from '@/lib/utils/validation';

const toggleSchema = z.object({
  id: z.string().min(1),
  is_enabled: z.boolean(),
});

export const GET = withApiHandler(
  async () => {
    const supabase = await createClient();
    const { data, error } = await supabase.from('feature_toggles').select('*');
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data });
  },
  { routeName: 'admin.toggles.list' }
);

export const PATCH = withApiHandler(
  async (request: NextRequest) => {
    const supabase = await createClient();
    const body = await request.json();
    const validated = validateBody(toggleSchema, body);

    const { data, error } = await supabase
      .from('feature_toggles')
      .update({ is_enabled: validated.is_enabled })
      .eq('id', validated.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data });
  },
  {
    routeName: 'admin.toggles.update',
    requiredRole: 'superadmin',
    requiredPermissions: ['toggles:manage'],
  }
);
