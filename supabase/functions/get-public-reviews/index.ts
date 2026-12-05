import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Content-Type': 'application/json',
  'Cache-Control': 'public, max-age=300, s-maxage=300',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'GET') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Cache-Control': 'no-store' },
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(JSON.stringify({ reviews: [] }), {
        status: 503,
        headers: { ...corsHeaders, 'Cache-Control': 'no-store' },
      });
    }

    const db = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Only completed-signature feedback with explicit consent and admin approval is public.
    const { data, error } = await db
      .from('customer_feedback')
      .select('id, client_name, rating, comment, service_name')
      .eq('source', 'signature')
      .eq('public_display_consent', true)
      .eq('publication_status', 'approved')
      .eq('is_complaint', false)
      .not('comment', 'is', null)
      .neq('comment', '')
      .order('is_featured', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(6);

    if (error) throw error;

    const reviews = (data || []).map((review) => ({
      id: review.id,
      display_name: (review.client_name || 'Customer').trim().split(/\s+/)[0],
      rating: review.rating,
      comment: review.comment,
      service_name: review.service_name,
    }));

    return new Response(JSON.stringify({ reviews }), { headers: corsHeaders });
  } catch (error) {
    console.error('get-public-reviews failed:', error instanceof Error ? error.message : 'Unknown error');
    return new Response(JSON.stringify({ reviews: [] }), {
      status: 503,
      headers: { ...corsHeaders, 'Cache-Control': 'no-store' },
    });
  }
});
