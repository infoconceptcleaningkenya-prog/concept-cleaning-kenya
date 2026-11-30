import { supabase, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "@/integrations/supabase/client";

export type WebsiteBundleItem = {
  id: string;
  service_id: string;
  item_label: string | null;
  size_label: string | null;
  quantity: number;
  individual_price: number | null;
  complimentary: boolean;
  display_order: number;
  service_name: string;
  service_description?: string;
};

export type WebsiteBundle = {
  id: string;
  offer_key: string;
  title: string;
  description: string;
  terms?: string;
  price_mode: "starting_from";
  price_value: number;
  currency: string;
  featured: boolean;
  display_order: number;
  items: WebsiteBundleItem[];
};

export type WebsiteServiceRequestPayload = {
  customer_type: "guest" | "registered";
  bundle_offer_id?: string | null;
  name: string;
  phone: string;
  email?: string | null;
  location: string;
  property_type?: string | null;
  property_name?: string | null;
  preferred_date?: string | null;
  preferred_time?: string | null;
  payment_preference?: string | null;
  instructions?: string | null;
  selected_assets?: Array<Record<string, unknown>>;
  items: Array<{ service_id: string; quantity: number }>;
};

type IntakeResponse = {
  success?: boolean;
  duplicate?: boolean;
  request_id?: string;
  request_reference?: string;
  lead_id?: string;
  services?: any[];
  error?: string;
};

const ENDPOINT = SUPABASE_URL.replace(/\/+$/, "") + "/functions/v1/website-service-intake";
const SUBMISSION_KEY = "concept-website-service-submission";
let memorySubmission: { signature: string; id: string } | null = null;

const readJson = async (response: Response): Promise<IntakeResponse> =>
  response.json().catch(() => ({} as IntakeResponse));

const submissionIdFor = (payload: WebsiteServiceRequestPayload) => {
  const signature = JSON.stringify(payload);
  try {
    const stored = sessionStorage.getItem(SUBMISSION_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as { signature?: string; id?: string };
      if (parsed.signature === signature && parsed.id) return parsed.id;
    }
    const id = crypto.randomUUID();
    sessionStorage.setItem(SUBMISSION_KEY, JSON.stringify({ signature, id }));
    memorySubmission = { signature, id };
    return id;
  } catch {
    if (memorySubmission?.signature === signature) return memorySubmission.id;
    const id = crypto.randomUUID();
    memorySubmission = { signature, id };
    return id;
  }
};

const clearSubmissionId = () => {
  memorySubmission = null;
  try { sessionStorage.removeItem(SUBMISSION_KEY); } catch { /* storage may be unavailable */ }
};

export async function fetchWebsiteServices(): Promise<any[]> {
  const response = await fetch(ENDPOINT, {
    method: "GET",
    headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
  });
  const result = await readJson(response);
  if (!response.ok) {
    throw new Error(result.error || "We could not load the service catalogue. Please try again.");
  }
  if (!Array.isArray(result.services)) {
    throw new Error("The service catalogue returned an invalid response.");
  }
  return result.services;
}

export async function fetchWebsiteBundles(): Promise<WebsiteBundle[]> {
  const response = await fetch(ENDPOINT, {
    method: "GET",
    headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
  });
  const result = await readJson(response);
  if (!response.ok) {
    throw new Error(result.error || "We could not load the bundle catalogue. Please try again.");
  }
  if (!Array.isArray((result as any).bundles)) {
    throw new Error("The bundle catalogue returned an invalid response.");
  }
  return (result as any).bundles as WebsiteBundle[];
}

export async function submitWebsiteServiceRequest(payload: WebsiteServiceRequestPayload) {
  const { data, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;

  const headers = new Headers({
    apikey: SUPABASE_PUBLISHABLE_KEY,
    "Content-Type": "application/json",
  });

  if (payload.customer_type === "registered") {
    const accessToken = data.session?.access_token;
    if (!accessToken) {
      throw new Error("Your session has expired. Please sign in again before submitting your request.");
    }
    headers.set("Authorization", "Bearer " + accessToken);
  }

  const client_submission_id = submissionIdFor(payload);
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers,
    body: JSON.stringify({ ...payload, client_submission_id }),
  });
  const result = await readJson(response);

  if (!response.ok) {
    throw new Error(result.error || "We could not submit your service request. Please try again.");
  }
  if (!result.success || !result.request_reference) {
    throw new Error(result.error || "The booking service returned an incomplete confirmation.");
  }

  clearSubmissionId();
  return result as IntakeResponse & { success: true; request_reference: string };
}
