import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import { requireAdminActor } from '@/lib/auth/serverAuth';
import { createClient } from '@/lib/supabase/server';

export const GET = withApiHandler(
  async (request: NextRequest) => {
    await requireAdminActor(request);
    const supabase = await createClient();

    const [{ count: orders }, { count: users }, { count: enquiries }] =
      await Promise.all([
        supabase.from('orders').select('*', { count: 'exact', head: true }),
        supabase.from('users').select('*', { count: 'exact', head: true }),
        supabase.from('enquiries').select('*', { count: 'exact', head: true }),
      ]);

    return NextResponse.json({
      success: true,
      data: { orders, users, enquiries },
    });
  },
  { routeName: 'admin.analytics' }
);
