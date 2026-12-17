import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import { requireAuthenticatedActor } from '@/lib/auth/serverAuth';
import { createClient } from '@/lib/supabase/server';
import { NotFoundError } from '@/lib/utils/errors';

export const PATCH = withApiHandler<{ id: string }>(
  async (request: NextRequest, { params }) => {
    const { id } = await params;
    const actor = await requireAuthenticatedActor(request);
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id)
      .eq('user_id', actor.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    if (!data) throw new NotFoundError();
    return NextResponse.json({ success: true, data });
  },
  { routeName: 'notifications.mark_read' }
);
