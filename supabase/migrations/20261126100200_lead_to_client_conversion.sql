-- Atomically convert a CRM lead into the existing clients master.
-- Reuses a matching client and refuses ambiguous identity matches.

CREATE OR REPLACE FUNCTION public.convert_lead_to_client(p_lead_id uuid)
RETURNS TABLE (client_id uuid, client_created boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_lead public.leads%ROWTYPE;
  v_phone text;
  v_phone_key text;
  v_email text;
  v_phone_count integer := 0;
  v_email_count integer := 0;
  v_phone_client uuid;
  v_email_client uuid;
  v_client_id uuid;
  v_created boolean := false;
BEGIN
  IF auth.uid() IS NULL OR NOT (
    public.has_role('admin'::public.app_role, auth.uid())
    OR public.has_role('super_admin'::public.app_role, auth.uid())
  ) THEN
    RAISE EXCEPTION 'Only ERP administrators can convert leads'
      USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_lead
  FROM public.leads
  WHERE id = p_lead_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Lead not found' USING ERRCODE = 'P0002';
  END IF;

  IF v_lead.status = 'converted' AND v_lead.converted_client_id IS NOT NULL THEN
    RETURN QUERY SELECT v_lead.converted_client_id, false;
    RETURN;
  END IF;

  IF v_lead.status = 'lost' THEN
    RAISE EXCEPTION 'A lost lead cannot be converted. Update its status first.';
  END IF;

  v_phone := NULLIF(btrim(COALESCE(v_lead.phone, '')), '');
  IF v_phone IS NULL THEN
    v_phone := NULLIF(btrim(COALESCE(v_lead.whatsapp_number, '')), '');
  END IF;
  v_phone_key := NULLIF(regexp_replace(COALESCE(v_phone, ''), '[^0-9]', '', 'g'), '');
  v_email := NULLIF(lower(btrim(COALESCE(v_lead.email, ''))), '');

  IF v_phone_key IS NULL AND v_email IS NULL THEN
    RAISE EXCEPTION 'A phone number, WhatsApp number or email is required to identify the client.';
  END IF;

  -- Acquire identity locks in a consistent order to prevent concurrent duplicate creation.
  IF v_phone_key IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtext('phone:' || v_phone_key));
  END IF;
  IF v_email IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtext('email:' || v_email));
  END IF;

  IF v_phone_key IS NOT NULL THEN
    SELECT count(*)::integer INTO v_phone_count
    FROM public.clients c
    WHERE regexp_replace(COALESCE(c.phone, ''), '[^0-9]', '', 'g') = v_phone_key;
    IF v_phone_count > 1 THEN
      RAISE EXCEPTION 'Multiple existing clients share this phone number. Resolve the duplicate records before converting.';
    ELSIF v_phone_count = 1 THEN
      SELECT c.id INTO v_phone_client
      FROM public.clients c
      WHERE regexp_replace(COALESCE(c.phone, ''), '[^0-9]', '', 'g') = v_phone_key
      LIMIT 1;
    END IF;
  END IF;

  IF v_email IS NOT NULL THEN
    SELECT count(*)::integer INTO v_email_count
    FROM public.clients c
    WHERE lower(btrim(COALESCE(c.email, ''))) = v_email;
    IF v_email_count > 1 THEN
      RAISE EXCEPTION 'Multiple existing clients share this email address. Resolve the duplicate records before converting.';
    ELSIF v_email_count = 1 THEN
      SELECT c.id INTO v_email_client
      FROM public.clients c
      WHERE lower(btrim(COALESCE(c.email, ''))) = v_email
      LIMIT 1;
    END IF;
  END IF;

  IF v_phone_client IS NOT NULL AND v_email_client IS NOT NULL
     AND v_phone_client <> v_email_client THEN
    RAISE EXCEPTION 'The phone number and email match different client records. Resolve the identity conflict before converting.';
  END IF;

  v_client_id := COALESCE(v_phone_client, v_email_client);

  IF v_client_id IS NULL THEN
    IF v_phone IS NULL THEN
      RAISE EXCEPTION 'A phone number is required to create a new client record.';
    END IF;

    INSERT INTO public.clients (name, phone, email, location)
    VALUES (
      btrim(v_lead.full_name),
      v_phone,
      v_email,
      NULLIF(btrim(COALESCE(v_lead.location, '')), '')
    )
    RETURNING id INTO v_client_id;
    v_created := true;
  END IF;

  UPDATE public.leads
  SET status = 'converted',
      converted_client_id = v_client_id,
      converted_at = now()
  WHERE id = p_lead_id;

  UPDATE public.crm_activities
  SET client_id = v_client_id
  WHERE lead_id = p_lead_id AND client_id IS NULL;

  UPDATE public.crm_tasks
  SET client_id = v_client_id
  WHERE lead_id = p_lead_id AND client_id IS NULL;

  RETURN QUERY SELECT v_client_id, v_created;
END;
$$;

REVOKE ALL ON FUNCTION public.convert_lead_to_client(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.convert_lead_to_client(uuid) TO authenticated;

COMMENT ON FUNCTION public.convert_lead_to_client(uuid) IS
  'Atomically links a lead to an existing client or creates one, then links CRM activities and tasks.';
