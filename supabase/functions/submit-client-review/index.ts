import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
};

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    if (!req.headers.get('content-type')?.toLowerCase().includes('application/json')) {
      return json({ error: 'Content-Type must be application/json.' }, 415);
    }

    // Enforce the limit against the actual body, not only the optional Content-Length header.
    const rawBody = await req.text();
    if (new TextEncoder().encode(rawBody).byteLength > 8192) {
      return json({ error: 'Request too large.' }, 413);
    }

    let body: Record<string, unknown>;
    try {
      const parsed: unknown = JSON.parse(rawBody);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return json({ error: 'Invalid request body.' }, 400);
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return json({ error: 'Invalid JSON request body.' }, 400);
    }

    const token = typeof body.token === 'string' ? body.token.trim() : '';
    const rating = Number(body.rating);
    const comment = typeof body.comment === 'string' ? body.comment.trim() : '';
    const publicConsent = body.publicDisplayConsent === true;

    if (
      token.length < 32 ||
      token.length > 256 ||
      token !== body.token ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5 ||
      comment.length > 1200
    ) {
      return json({ error: 'Please provide a valid rating and feedback.' }, 400);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !serviceRoleKey) {
      console.error('submit-client-review is missing required Supabase configuration.');
      return json({ error: 'Feedback is temporarily unavailable. Please try again later.' }, 503);
    }

    const db = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // The signature endpoint marks this token as used after the customer signs.
    // The token remains valid for the feedback step only until its original expiry.
    const { data: tokenRow, error: tokenError } = await db
      .from('signature_tokens')
      .select('booking_id, used, expires_at')
      .eq('token', token)
      .maybeSingle();

    if (tokenError) throw tokenError;
    if (
      !tokenRow ||
      tokenRow.used !== true ||
      !tokenRow.expires_at ||
      new Date(tokenRow.expires_at).getTime() <= Date.now()
    ) {
      return json({
        error: 'This feedback link is no longer valid. Please contact our team if you need assistance.',
      }, 400);
    }

    const { data: booking, error: bookingError } = await db
      .from('bookings')
      .select('id, client_id, client_name, agent_id, line_items')
      .eq('id', tokenRow.booking_id)
      .maybeSingle();

    if (bookingError) throw bookingError;
    if (!booking) {
      return json({ error: 'The booking linked to this feedback request could not be found.' }, 404);
    }

    // A partial unique index on booking_id/source=signature prevents repeat submissions,
    // including concurrent requests that arrive before the first response completes.
    const items = Array.isArray(booking.line_items) ? booking.line_items : [];
    const firstItem = items[0] && typeof items[0] === 'object'
      ? items[0] as Record<string, unknown>
      : {};
    const serviceName = typeof firstItem.name === 'string'
      ? firstItem.name.slice(0, 160)
      : typeof firstItem.service_name === 'string'
        ? firstItem.service_name.slice(0, 160)
        : null;

    const { error: insertError } = await db.from('customer_feedback').insert({
      booking_id: booking.id,
      client_id: booking.client_id,
      client_name: String(booking.client_name || 'Customer').slice(0, 160),
      agent_id: booking.agent_id,
      service_name: serviceName,
      rating,
      comment: comment || null,
      is_complaint: rating <= 2,
      submitted_by_role: 'customer',
      source: 'signature',
      public_display_consent: publicConsent,
      publication_status: publicConsent && rating > 2 ? 'pending' : 'private',
    });

    if (insertError?.code === '23505') {
      return json({ error: 'Feedback has already been submitted for this booking.' }, 409);
    }
    if (insertError) throw insertError;

    return json({ success: true }, 201);
  } catch (error) {
    // Never log the submitted token, customer comment, or other personal data.
    console.error('submit-client-review failed:', error instanceof Error ? error.message : 'Unknown error');
    return json({ error: 'Unable to save feedback. Please try again.' }, 500);
  }
});
