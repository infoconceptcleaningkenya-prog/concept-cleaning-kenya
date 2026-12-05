import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileText, Images, MessageCircle, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { whatsappLink, adminBookingAlert } from "@/lib/whatsapp";
import { generateInvoiceNumber } from "@/lib/numbering";
import { getRewardTier } from "@/lib/rewards";

const AdminBookings = () => {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const load = async () => {
    const bk = await supabase.from("bookings").select("*, clients(full_name, phone, location), services(name, category)").order("created_at", { ascending: false });
    setBookings(bk.data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const updateStatus = async (id: string, status: string) => {
    const { error } = await supabase.from("bookings").update({ status }).eq("id", id);
    if (error) { toast.error("Failed to update"); return; }
    const booking = bookings.find((b) => b.id === id);
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
    toast.success(`Status updated to ${status}`);

    // Auto-assign reward on completion
    if (status === "completed" && booking) {
      const { data: svc } = await supabase.from("services").select("base_price").eq("id", booking.service_id).single();
      const amount = svc?.base_price ?? 0;
      const tier = getRewardTier(amount);
      if (tier) {
        const { data: existing } = await supabase.from("rewards").select("id").eq("booking_id", id).limit(1);
        if (!existing || existing.length === 0) {
          await supabase.from("rewards").insert({
            booking_id: id,
            client_id: booking.client_id,
            amount,
            tier: tier.label,
            items: tier.items,
            status: "Pending",
          });
          toast.success(`🎁 ${tier.label} reward assigned!`);
        }
      }
    }
  };

  const generateInvoice = async (b: any) => {
    if (b.status !== "completed") {
      toast.error("Only completed bookings can generate invoices");
      return;
    }
    const { data: svc } = await supabase.from("services").select("base_price").eq("id", b.service_id).single();
    const amount = svc?.base_price ?? 0;
    const invNum = await generateInvoiceNumber();

    const { error } = await supabase.from("invoices").insert({
      invoice_number: invNum,
      booking_id: b.id,
      client_id: b.client_id,
      service: b.services?.name || b.service || "Cleaning service",
      amount,
      status: "Pending",
      approval_status: "Pending",
    });
    if (error) {
      if (error.code === "23505") toast.error("Invoice already exists");
      else toast.error("Failed to generate invoice");
      return;
    }
    toast.success(`Invoice ${invNum} generated`);
  };

  const postToPortfolio = (b: any) => {
    if (b.status !== "completed") {
      toast.error("Only completed bookings can be posted");
      return;
    }
    const params = new URLSearchParams({
      booking_id: b.id, client_id: b.client_id ?? "", service: b.services?.name || b.service || "Cleaning service",
      client_name: (b.clients as any)?.full_name ?? b.client_name ?? "", date: b.service_date,
    });
    window.location.href = `/admin/portfolio?${params.toString()}`;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">All Bookings</h2>
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left p-3 font-medium text-muted-foreground">Booking #</th>
                <th className="text-left p-3 font-medium text-muted-foreground">Client</th>
                <th className="text-left p-3 font-medium text-muted-foreground hidden sm:table-cell">Service</th>
                <th className="text-left p-3 font-medium text-muted-foreground hidden md:table-cell">Date</th>
                <th className="text-left p-3 font-medium text-muted-foreground">Status</th>
                <th className="text-left p-3 font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading && <tr><td colSpan={6} className="p-4 text-center text-muted-foreground">Loading...</td></tr>}
              {!loading && bookings.length === 0 && <tr><td colSpan={6} className="p-4 text-center text-muted-foreground">No bookings yet.</td></tr>}
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="p-3 font-mono text-xs">{b.booking_code || b.id.slice(0, 8).toUpperCase()}</td>
                  <td className="p-3">
                    <p className="font-medium">{(b.clients as any)?.full_name ?? b.client_name ?? "—"}</p>
                    <p className="text-xs text-muted-foreground">{(b.clients as any)?.phone ?? b.client_phone ?? ""}</p>
                  </td>
                  <td className="p-3 hidden sm:table-cell">{b.services?.name || b.service || "—"}</td>
                  <td className="p-3 hidden md:table-cell text-muted-foreground">{b.service_date}{b.service_time ? ` · ${b.service_time}` : ""}</td>
                  <td className="p-3">
                    <Select value={b.status} onValueChange={(v) => updateStatus(b.id, v)}>
                      <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["pending", "confirmed", "completed", "cancelled", "fully_confirmed"].map((s) => <SelectItem key={s} value={s}>{s.replace("_", " ")}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="p-3">
                    <div className="flex gap-1 flex-wrap">
                      <Button variant="ghost" size="sm" className="text-xs" onClick={() => generateInvoice(b)} disabled={b.status !== "completed"}>
                        <FileText className="w-3.5 h-3.5 mr-1" /> Invoice
                      </Button>
                      <Button variant="ghost" size="sm" className="text-xs" onClick={() => postToPortfolio(b)} disabled={b.status !== "completed"}>
                        <Images className="w-3.5 h-3.5 mr-1" /> Post
                      </Button>
                      <Button variant="ghost" size="sm" className="text-xs" asChild>
                        <a href={whatsappLink(adminBookingAlert({ name: (b.clients as any)?.full_name ?? b.client_name ?? "", phone: (b.clients as any)?.phone ?? b.client_phone ?? "", service: b.services?.name || b.service || "Cleaning service", location: b.location ?? "", date: b.service_date }))} target="_blank" rel="noopener noreferrer">
                          <MessageCircle className="w-3.5 h-3.5 mr-1" /> WA
                        </a>
                      </Button>
                      {b.staff_signature && <span className="text-xs text-emerald-700 inline-flex items-center"><CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Staff signed</span>}
                      {b.client_signature && <span className="text-xs text-emerald-700 inline-flex items-center"><CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Client signed</span>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default AdminBookings;
