import type { ServiceLine } from "@/lib/pricing";

const ERP_INTAKE_URL = "https://bauvxqckhcymtdbttafv.supabase.co/functions/v1/website-service-intake";

export interface ERPService {
  id: string;
  name: string;
  description: string;
  price_value: number;
  price_type: string;
  pricing_unit: string;
  category_id: string | null;
  category_name: string;
  is_active: boolean;
}

export async function fetchERPServices(): Promise<ERPService[]> {
  const response = await fetch(ERP_INTAKE_URL, { method: "GET" });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "Unable to load the service catalogue");
  return Array.isArray(body.services) ? body.services : [];
}

export async function submitERPServiceRequest(payload: Record<string, unknown>): Promise<{ request_reference: string }> {
  const response = await fetch(ERP_INTAKE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || !body.success || !body.request_reference) {
    throw new Error(body.error || "Unable to submit your service request");
  }
  return body;
}
