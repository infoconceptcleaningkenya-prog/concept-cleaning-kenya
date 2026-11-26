-- CRM foundation adapted to the new website's existing clients, services and bookings.
-- Adds prospect and follow-up records without replacing the existing clients master.

CREATE SEQUENCE IF NOT EXISTS public.lead_code_seq START WITH 1 INCREMENT BY 1;

CREATE TABLE public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_code text NOT NULL UNIQUE,
  full_name text NOT NULL,
  phone text,
  whatsapp_number text,
  email text,
  location text,
  service_interest text,
  service_id uuid REFERENCES public.services(id) ON DELETE SET NULL,
  source text NOT NULL DEFAULT 'other',
  status text NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost', 'converted')),
  priority text NOT NULL DEFAULT 'normal'
    CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  estimated_value numeric NOT NULL DEFAULT 0 CHECK (estimated_value >= 0),
  notes text,
  assigned_to uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  booking_id uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  converted_client_id uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  converted_at timestamptz,
  lost_reason text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT leads_converted_client_consistency CHECK (
    (status = 'converted' AND converted_client_id IS NOT NULL) OR status <> 'converted'
  )
);

CREATE TABLE public.crm_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid REFERENCES public.clients(id) ON DELETE CASCADE,
  lead_id uuid REFERENCES public.leads(id) ON DELETE CASCADE,
  activity_type text NOT NULL CHECK (
    activity_type IN ('call', 'whatsapp', 'sms', 'email', 'meeting', 'note', 'quotation', 'booking', 'follow_up', 'complaint', 'other')
  ),
  subject text NOT NULL,
  description text,
  activity_date timestamptz NOT NULL DEFAULT now(),
  outcome text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT crm_activities_parent_check CHECK (client_id IS NOT NULL OR lead_id IS NOT NULL)
);

CREATE TABLE public.crm_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid REFERENCES public.clients(id) ON DELETE CASCADE,
  lead_id uuid REFERENCES public.leads(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  task_type text NOT NULL DEFAULT 'follow_up'
    CHECK (task_type IN ('follow_up', 'call', 'whatsapp', 'email', 'meeting', 'quotation', 'booking', 'payment', 'complaint', 'other')),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
  priority text NOT NULL DEFAULT 'normal'
    CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  due_at timestamptz,
  assigned_to uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  completed_at timestamptz,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT crm_tasks_parent_check CHECK (client_id IS NOT NULL OR lead_id IS NOT NULL)
);

CREATE INDEX idx_leads_status ON public.leads(status);
CREATE INDEX idx_leads_phone ON public.leads(phone);
CREATE INDEX idx_leads_source ON public.leads(source);
CREATE INDEX idx_leads_assigned_to ON public.leads(assigned_to);
CREATE INDEX idx_leads_converted_client ON public.leads(converted_client_id);
CREATE INDEX idx_leads_booking_id ON public.leads(booking_id);
CREATE INDEX idx_leads_created_at ON public.leads(created_at DESC);
CREATE INDEX idx_crm_activities_client ON public.crm_activities(client_id);
CREATE INDEX idx_crm_activities_lead ON public.crm_activities(lead_id);
CREATE INDEX idx_crm_activities_date ON public.crm_activities(activity_date DESC);
CREATE INDEX idx_crm_tasks_client ON public.crm_tasks(client_id);
CREATE INDEX idx_crm_tasks_lead ON public.crm_tasks(lead_id);
CREATE INDEX idx_crm_tasks_assigned_to ON public.crm_tasks(assigned_to);
CREATE INDEX idx_crm_tasks_status ON public.crm_tasks(status);
CREATE INDEX idx_crm_tasks_due_at ON public.crm_tasks(due_at);

CREATE OR REPLACE FUNCTION public.set_crm_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.assign_lead_code()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.lead_code IS NULL OR NEW.lead_code = '' THEN
    NEW.lead_code := 'LEAD-' || lpad(nextval('public.lead_code_seq')::text, 6, '0');
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.assign_lead_code() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER leads_assign_code BEFORE INSERT ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.assign_lead_code();
CREATE TRIGGER leads_updated_at BEFORE UPDATE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.set_crm_updated_at();
CREATE TRIGGER crm_tasks_updated_at BEFORE UPDATE ON public.crm_tasks
  FOR EACH ROW EXECUTE FUNCTION public.set_crm_updated_at();

GRANT SELECT, INSERT, UPDATE, DELETE ON public.leads TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.crm_activities TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.crm_tasks TO authenticated;
GRANT ALL ON public.leads, public.crm_activities, public.crm_tasks TO service_role;

ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crm_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crm_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ERP admins read leads" ON public.leads FOR SELECT TO authenticated
  USING (public.has_role('admin'::public.app_role, auth.uid()) OR public.has_role('super_admin'::public.app_role, auth.uid()));
CREATE POLICY "ERP admins create leads" ON public.leads FOR INSERT TO authenticated
  WITH CHECK (public.has_role('admin'::public.app_role, auth.uid()) OR public.has_role('super_admin'::public.app_role, auth.uid()));
CREATE POLICY "ERP admins update leads" ON public.leads FOR UPDATE TO authenticated
  USING (public.has_role('admin'::public.app_role, auth.uid()) OR public.has_role('super_admin'::public.app_role, auth.uid()))
  WITH CHECK (public.has_role('admin'::public.app_role, auth.uid()) OR public.has_role('super_admin'::public.app_role, auth.uid()));
CREATE POLICY "Super admins delete leads" ON public.leads FOR DELETE TO authenticated
  USING (public.has_role('super_admin'::public.app_role, auth.uid()));

CREATE POLICY "ERP admins read CRM activities" ON public.crm_activities FOR SELECT TO authenticated
  USING (public.has_role('admin'::public.app_role, auth.uid()) OR public.has_role('super_admin'::public.app_role, auth.uid()));
CREATE POLICY "ERP admins create CRM activities" ON public.crm_activities FOR INSERT TO authenticated
  WITH CHECK (public.has_role('admin'::public.app_role, auth.uid()) OR public.has_role('super_admin'::public.app_role, auth.uid()));
CREATE POLICY "ERP admins update CRM activities" ON public.crm_activities FOR UPDATE TO authenticated
  USING (public.has_role('admin'::public.app_role, auth.uid()) OR public.has_role('super_admin'::public.app_role, auth.uid()))
  WITH CHECK (public.has_role('admin'::public.app_role, auth.uid()) OR public.has_role('super_admin'::public.app_role, auth.uid()));
CREATE POLICY "Super admins delete CRM activities" ON public.crm_activities FOR DELETE TO authenticated
  USING (public.has_role('super_admin'::public.app_role, auth.uid()));

CREATE POLICY "ERP admins read CRM tasks" ON public.crm_tasks FOR SELECT TO authenticated
  USING (public.has_role('admin'::public.app_role, auth.uid()) OR public.has_role('super_admin'::public.app_role, auth.uid()));
CREATE POLICY "ERP admins create CRM tasks" ON public.crm_tasks FOR INSERT TO authenticated
  WITH CHECK (public.has_role('admin'::public.app_role, auth.uid()) OR public.has_role('super_admin'::public.app_role, auth.uid()));
CREATE POLICY "ERP admins update CRM tasks" ON public.crm_tasks FOR UPDATE TO authenticated
  USING (public.has_role('admin'::public.app_role, auth.uid()) OR public.has_role('super_admin'::public.app_role, auth.uid()))
  WITH CHECK (public.has_role('admin'::public.app_role, auth.uid()) OR public.has_role('super_admin'::public.app_role, auth.uid()));
CREATE POLICY "Super admins delete CRM tasks" ON public.crm_tasks FOR DELETE TO authenticated
  USING (public.has_role('super_admin'::public.app_role, auth.uid()));

COMMENT ON TABLE public.leads IS 'CRM prospects managed before conversion into the existing clients master.';
COMMENT ON TABLE public.crm_activities IS 'Contact and service interaction history for leads and existing clients.';
COMMENT ON TABLE public.crm_tasks IS 'Follow-up tasks linked to leads and existing clients.';
