import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import { requireAdminActor } from '@/lib/auth/serverAuth';
import { createClient } from '@/lib/supabase/server';

export const GET = withApiHandler(
  async (request: NextRequest) => {
    await requireAdminActor(request);
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('users')
      .select('id, email, name, phone, role, created_at')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data });
  },
  { routeName: 'admin.users.list' }
);
