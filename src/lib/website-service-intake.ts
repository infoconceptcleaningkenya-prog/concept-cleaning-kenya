import { supabase, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "@/integrations/supabase/client";

export type WebsiteCatalogueRecord = Record<string, unknown> & {
  id: string | number;
};

export type WebsiteCatalogue = {
  services: WebsiteCatalogueRecord[];
  bundles: WebsiteCatalogueRecord[];
};

type IntakeResponse = {
  success?: boolean;
  duplicate?: boolean;
  request_id?: string;
  request_reference?: string;
  lead_id?: string;
  error?: string;
};

export type WebsiteServiceRequestPayload = {
  customer_type: "guest" | "registered";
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
  bundle_offer_id?: string | null;
};

const ENDPOINT = SUPABASE_URL.replace(/\\/+$/, "") + "/functions/v1/website-service-intake";
const SUBMISSION_KEY = "concept-website-service-submission";
let memorySubmission: { signature: string; id: string } | null = null;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const asIntakeResponse = (value: unknown): IntakeResponse => {
  if (!isRecord(value)) return {};
  return {
    success: typeof value.success === "boolean" ? value.success : undefined,
    duplicate: typeof value.duplicate === "boolean" ? value.duplicate : undefined,
    request_id: typeof value.request_id === "string" ? value.request_id : undefined,
    request_reference: typeof value.request_reference === "string" ? value.request_reference : undefined,
    lead_id: typeof value.lead_id === "string" ? value.lead_id : undefined,
    error: typeof value.error === "string" ? value.error : undefined,
  };
};

const readJson = async (response: Response): Promise<unknown> => {
  try {
    return await response.json();
  } catch {
    return null;
  }
};

const parseCatalogueRecords = (value: unknown): WebsiteCatalogueRecord[] | null => {
  if (!Array.isArray(value)) return null;
  if (!value.every((entry): entry is WebsiteCatalogueRecord =>
    isRecord(entry) && (typeof entry.id === "string" || typeof entry.id === "number")
  )) return null;
  return value;
};

export const parseWebsiteCatalogue = (value: unknown): WebsiteCatalogue => {
  if (!isRecord(value)) {
    throw new Error("The service catalogue returned an invalid response.");
  }

  const services = parseCatalogueRecords(value.services);
  const bundles = value.bundles == null ? [] : parseCatalogueRecords(value.bundles);
  if (!services || !bundles) {
    throw new Error("The service catalogue returned an invalid response.");
  }

  return { services, bundles };
};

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

export async function fetchWebsiteCatalogue(): Promise<WebsiteCatalogue> {
  const response = await fetch(ENDPOINT, {
    method: "GET",
    headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
  });
  const result = await readJson(response);
  if (!response.ok) {
    const error = isRecord(result) && typeof result.error === "string" ? result.error : null;
    throw new Error(error || "We could not load the service catalogue. Please try again.");
  }
  return parseWebsiteCatalogue(result);
}

export async function fetchWebsiteServices(): Promise<WebsiteCatalogueRecord[]> {
  const catalogue = await fetchWebsiteCatalogue();
  return catalogue.services;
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
  const result = asIntakeResponse(await readJson(response));

  if (!response.ok) {
    throw new Error(result.error || "We could not submit your service request. Please try again.");
  }
  if (result.success !== true || !result.request_reference) {
    throw new Error(result.error || "The booking service returned an incomplete confirmation.");
  }

  clearSubmissionId();
  return result as IntakeResponse & { success: true; request_reference: string };
}
