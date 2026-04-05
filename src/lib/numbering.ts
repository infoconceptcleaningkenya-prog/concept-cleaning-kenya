import { supabase } from "@/integrations/supabase/client";

export const generateBookingNumber = async (): Promise<string> => {
  const { data } = await supabase.rpc("nextval_booking" as any);
  // Fallback if rpc not available
  const num = data ?? Date.now() % 100000;
  return `BK-${String(num).padStart(3, "0")}`;
};

export const generateInvoiceNumber = async (): Promise<string> => {
  const { data } = await supabase.rpc("nextval_invoice" as any);
  const num = data ?? Date.now() % 100000;
  return `INV-${String(num).padStart(3, "0")}`;
};
