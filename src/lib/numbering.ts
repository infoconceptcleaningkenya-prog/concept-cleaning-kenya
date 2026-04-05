import { supabase } from "@/integrations/supabase/client";

export const generateBookingNumber = async (): Promise<string> => {
  const { count } = await supabase.from("bookings").select("id", { count: "exact", head: true });
  const num = (count ?? 0) + 1;
  return `BK-${String(num).padStart(3, "0")}`;
};

export const generateInvoiceNumber = async (): Promise<string> => {
  const { count } = await supabase.from("invoices").select("id", { count: "exact", head: true });
  const num = (count ?? 0) + 1;
  return `INV-${String(num).padStart(3, "0")}`;
};
