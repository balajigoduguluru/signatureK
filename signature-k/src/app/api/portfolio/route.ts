import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { handleApiError } from '@/lib/utils/errors';
import type { ApiResponse } from '@/types/api';

export async function GET(): Promise<NextResponse<ApiResponse<unknown>>> {
  try {
    const supabase = await createClient();
    let query = supabase.from('portfolio').select('*').order('created_at', { ascending: false });
    query = query.eq('is_public', true);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data, error: null });
  } catch (err) {
    return handleApiError(err);
  }
}
