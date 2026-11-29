-- Public commercial enquiries enter the existing CRM through a narrowly scoped RPC.
-- Anonymous visitors cannot read or directly write CRM lead records.

CREATE OR REPLACE FUNCTION public.submit_commercial_enquiry(p_payload jsonb)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_engagement text;
  v_contact_name text;
  v_company_name text;
  v_phone text;
  v_email text;
  v_location text;
  v_services text[];
  v_service_interest text;
  v_notes text;
  v_lead_id uuid;
BEGIN
  IF p_payload IS NULL OR jsonb_typeof(p_payload) <> 'object' THEN
    RAISE EXCEPTION 'Invalid enquiry payload.';
  END IF;

  -- Honeypot field: accept silently without creating a lead when populated.
  IF NULLIF(btrim(COALESCE(p_payload->>'company_website', '')), '') IS NOT NULL THEN
    RETURN gen_random_uuid();
  END IF;

  v_engagement := p_payload->>'engagement_type';
  IF v_engagement IS NULL OR v_engagement NOT IN ('one_time', 'recurring_contract', 'concierge_management') THEN
    RAISE EXCEPTION 'Select a valid commercial engagement option.';
  END IF;

  v_contact_name := NULLIF(btrim(COALESCE(p_payload->>'contact_name', '')), '');
  v_company_name := NULLIF(btrim(COALESCE(p_payload->>'company_name', '')), '');
  v_phone := NULLIF(btrim(COALESCE(p_payload->>'phone', '')), '');
  v_email := NULLIF(btrim(COALESCE(p_payload->>'email', '')), '');
  v_location := NULLIF(btrim(COALESCE(p_payload->>'location', '')), '');

  IF v_contact_name IS NULL OR v_company_name IS NULL OR v_phone IS NULL OR v_location IS NULL THEN
    RAISE EXCEPTION 'Name, business, phone and location are required.';
  END IF;
  IF length(v_contact_name) > 120 OR length(v_company_name) > 160
     OR length(v_phone) > 40 OR length(COALESCE(v_email, '')) > 160
     OR length(v_location) > 160 THEN
    RAISE EXCEPTION 'One or more enquiry fields are too long.';
  END IF;
  IF v_email IS NOT NULL AND v_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' THEN
    RAISE EXCEPTION 'Enter a valid email address.';
  END IF;

  IF jsonb_typeof(p_payload->'services') <> 'array' THEN
    RAISE EXCEPTION 'Select at least one service requirement.';
  END IF;
  SELECT array_agg(service_name)
    INTO v_services
  FROM (
    SELECT DISTINCT btrim(value) AS service_name
    FROM jsonb_array_elements_text(p_payload->'services') AS item(value)
    WHERE btrim(value) <> '' AND length(value) <= 120
    LIMIT 12
  ) selected_services;
  IF COALESCE(array_length(v_services, 1), 0) = 0 THEN
    RAISE EXCEPTION 'Select at least one service requirement.';
  END IF;

  v_service_interest := 'Commercial - ' ||
    CASE v_engagement
      WHEN 'one_time' THEN 'One-Time Cleaning'
      WHEN 'recurring_contract' THEN 'Recurring Cleaning Contract'
      ELSE 'Commercial Concierge Management'
    END;

  v_notes := concat_ws(E'\n',
    'Business: ' || v_company_name,
    'Engagement: ' || replace(initcap(replace(v_engagement, '_', ' ')), 'One Time', 'One-Time'),
    'Property type: ' || COALESCE(NULLIF(p_payload->>'property_type', ''), 'Not specified'),
    'Approximate size: ' || COALESCE(NULLIF(p_payload->>'building_size', ''), 'Not specified'),
    'Floors: ' || COALESCE(NULLIF(p_payload->>'floors', ''), 'Not specified'),
    'Services: ' || array_to_string(v_services, ', '),
    CASE WHEN v_engagement = 'one_time' THEN
      'Preferred date: ' || COALESCE(NULLIF(p_payload->>'preferred_date', ''), 'Not specified') ||
      E'\nPreferred access window: ' || COALESCE(NULLIF(p_payload->>'schedule', ''), 'Not specified')
    ELSE NULL END,
    CASE WHEN v_engagement = 'recurring_contract' THEN
      'Frequency: ' || COALESCE(NULLIF(p_payload->>'frequency', ''), 'Not specified') ||
      E'\nExpected duration: ' || COALESCE(NULLIF(p_payload->>'contract_duration', ''), 'Undecided') ||
      E'\nPreferred schedule: ' || COALESCE(NULLIF(p_payload->>'schedule', ''), 'Not specified')
    ELSE NULL END,
    CASE WHEN v_engagement = 'concierge_management' THEN
      'Current team: ' || COALESCE(NULLIF(p_payload->>'current_team', ''), 'Not specified') ||
      E'\nStaffing preference: ' || COALESCE(NULLIF(p_payload->>'staff_provision', ''), 'Not specified') ||
      E'\nSupervisor support: ' || COALESCE(NULLIF(p_payload->>'supervisor', ''), 'Not specified') ||
      E'\nNumber of locations: ' || COALESCE(NULLIF(p_payload->>'locations_count', ''), '1') ||
      E'\nOperational challenges: ' || COALESCE(NULLIF(p_payload->>'challenges', ''), 'Not specified')
    ELSE NULL END,
    'Additional notes: ' || COALESCE(NULLIF(p_payload->>'additional_notes', ''), 'None')
  );

  IF length(v_notes) > 8000 THEN
    RAISE EXCEPTION 'Please shorten the additional details and try again.';
  END IF;

  INSERT INTO public.leads (
    full_name, phone, whatsapp_number, email, location,
    service_interest, source, status, priority, estimated_value, notes
  ) VALUES (
    v_contact_name, v_phone, v_phone, v_email, v_location,
    v_service_interest, 'website', 'new', 'normal', 0, v_notes
  )
  RETURNING id INTO v_lead_id;

  RETURN v_lead_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_commercial_enquiry(jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_commercial_enquiry(jsonb) TO anon, authenticated;

COMMENT ON FUNCTION public.submit_commercial_enquiry(jsonb) IS
  'Accepts a validated commercial enquiry from the public website and creates a lead in the existing CRM without exposing direct public lead-table writes.';
