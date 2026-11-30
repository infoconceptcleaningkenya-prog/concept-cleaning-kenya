// Shared production Supabase project for the website and ERP.
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";
import { brokeredPreviewStorage } from "./previewAuthStorage";

export const SUPABASE_URL = "https://bauvxqckhcymtdbttafv.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_52yXlXoxKaInqJns7GZkrg_iDqAU4lv";

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storage: brokeredPreviewStorage(),
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
