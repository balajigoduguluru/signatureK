import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { handleApiError } from '@/lib/utils/errors';

export async function GET() {
  try {
    console.log('NEXT_PUBLIC_SUPABASE_URL:', process.env.NEXT_PUBLIC_SUPABASE_URL ? 'set' : 'not set');
    console.log('NEXT_PUBLIC_SUPABASE_ANON_KEY: set (length)', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.length);
    const supabase = await createClient();
    const { data, error } = await supabase.from('pricing').select('*').eq('is_active', true).order('rate', { ascending: true });
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data });
  } catch (err) {
    console.error('Error in pricing route:', err);
    return handleApiError(err);
  }
}
