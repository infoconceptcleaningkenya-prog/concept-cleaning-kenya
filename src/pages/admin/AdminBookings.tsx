import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileText, Images, MessageCircle, PenLine, RotateCcw, Loader2, CheckCircle2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { whatsappLink, adminBookingAlert } from "@/lib/whatsapp";
import { generateInvoiceNumber } from "@/lib/numbering";
import { getRewardTier } from "@/lib/rewards";
import RewardBadge from "@/components/RewardBadge";

const statusColor: Record<string, string> = {
  Pending: "bg-amber-100 text-amber-700",
  Approved: "bg-blue-100 text-blue-700",
  Completed: "bg-emerald-100 text-emerald-700",
  Cancelled: "bg-red-100 text-red-700",
};

const AdminBookings = () => {
  const [bookings, setBookings] = useState<any[]>([]);
  const [staffList, setStaffList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [adminSignBooking, setAdminSignBooking] = useState<any | null>(null);
  const [adminSignatureDrawn, setAdminSignatureDrawn] = useState(false);
  const [adminSignatureSaving, setAdminSignatureSaving] = useState(false);
  const [adminDrawing, setAdminDrawing] = useState(false);
  const [adminName, setAdminName] = useState("Administrator");
  const adminCanvasRef = useRef<HTMLCanvasElement>(null);
  const [requestClientBooking, setRequestClientBooking] = useState<any | null>(null);
  const [requestSending, setRequestSending] = useState(false);

  const load = async () => {
    const [bk, st] = await Promise.all([
      supabase.from("bookings").select("*, clients(name, phone, location)").order("created_at", { ascending: false }),
      supabase.from("staff").select("id, name").eq("status", "Active"),
    ]);
    setBookings(bk.data ?? []);
    setStaffList(st.data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    let active = true;
    const loadAdminName = async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return;
      const { data: profile } = await supabase.from("profiles").select("full_name").eq("user_id", data.user.id).maybeSingle();
      if (active) setAdminName(profile?.full_name || data.user.email || "Administrator");
    };
    void loadAdminName();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!adminSignBooking) return;
    const canvas = adminCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.width = rect.width * 2;
    canvas.height = rect.height * 2;
    ctx.scale(2, 2);
    ctx.strokeStyle = "#1a1a1a";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }, [adminSignBooking]);

  const updateStatus = async (id: string, status: string) => {
    const { error } = await supabase.from("bookings").update({ status }).eq("id", id);
    if (error) { toast.error("Failed to update"); return; }
    const booking = bookings.find((b) => b.id === id);
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
    toast.success(`Status updated to ${status}`);

    // Auto-assign reward on completion
    if (status === "Completed" && booking) {
      const { data: svc } = await supabase.from("services").select("price_value").eq("name", booking.service).single();
      const amount = svc?.price_value ?? 0;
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

  const assignStaff = async (bookingId: string, staffId: string) => {
    await supabase.from("bookings").update({ assigned_staff_id: staffId }).eq("id", bookingId);
    await supabase.from("job_assignments").insert({ booking_id: bookingId, staff_id: staffId });
    setBookings((prev) => prev.map((b) => (b.id === bookingId ? { ...b, assigned_staff_id: staffId } : b)));
    toast.success("Staff assigned");
  };

  const beginAdminSignature = (booking: any) => {
    setAdminSignatureDrawn(false);
    setAdminSignBooking(booking);
  };

  const getAdminPointer = (event: PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const startAdminDrawing = (event: React.PointerEvent<HTMLCanvasElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setAdminDrawing(true);
    setAdminSignatureDrawn(true);
    const ctx = event.currentTarget.getContext("2d");
    if (!ctx) return;
    const point = getAdminPointer(event);
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
  };

  const drawAdminSignature = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!adminDrawing) return;
    event.preventDefault();
    const ctx = event.currentTarget.getContext("2d");
    if (!ctx) return;
    const point = getAdminPointer(event);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
  };

  const clearAdminSignature = () => {
    const canvas = adminCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setAdminSignatureDrawn(false);
  };

  const saveAdminSignature = async () => {
    if (!adminSignBooking || !adminSignatureDrawn || adminSignatureSaving) return;
    const canvas = adminCanvasRef.current;
    if (!canvas) return;
    setAdminSignatureSaving(true);
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) throw new Error("Your admin session has expired. Please sign in again.");
      const { data: profile } = await supabase.from("profiles").select("full_name").eq("user_id", authData.user.id).maybeSingle();
      const signerName = profile?.full_name || authData.user.email || adminName;
      const { data: updated, error } = await supabase
        .from("bookings")
        .update({
          staff_signature: canvas.toDataURL("image/png"),
          staff_signed_at: new Date().toISOString(),
          staff_signed_name: signerName,
        })
        .eq("id", adminSignBooking.id)
        .is("staff_signature", null)
        .select("id")
        .maybeSingle();
      if (error) throw error;
      if (!updated) throw new Error("This booking already has an admin signature. Refresh the bookings list.");
      const signedBooking = { ...adminSignBooking, staff_signature: true, staff_signed_name: signerName };
      setBookings((prev) => prev.map((b) => b.id === adminSignBooking.id ? signedBooking : b));
      setAdminSignBooking(null);
      setRequestClientBooking(signedBooking);
      toast.success("Admin signature saved. You can now request the client's signature.");
    } catch (error: any) {
      toast.error(error?.message || "Unable to save admin signature.");
    } finally {
      setAdminSignatureSaving(false);
      setAdminDrawing(false);
    }
  };

  const sendClientSignatureRequest = async () => {
    if (!requestClientBooking || requestSending) return;
    const phoneRaw = String(requestClientBooking.clients?.phone || "").trim();
    if (!phoneRaw) {
      toast.error("This booking has no client phone number.");
      return;
    }
    const whatsappWindow = window.open("about:blank", "_blank");
    setRequestSending(true);
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) throw new Error("Your admin session has expired. Please sign in again.");
      const token = crypto.randomUUID() + "-" + Date.now().toString(36);
      const { error } = await supabase.from("signature_tokens").insert({
        booking_id: requestClientBooking.id,
        token,
        created_by: authData.user.id,
        client_id: requestClientBooking.client_id ?? null,
      });
      if (error) throw error;
      let phone = phoneRaw.replace(/\\s+/g, "").replace(/^0/, "254").replace(/^\\+/, "");
      if (!phone.startsWith("254")) phone = "254" + phone;
      const signUrl = "https://www.conceptcleaningservices.co.ke/sign?token=" + encodeURIComponent(token);
      const message = [
        "Hello " + (requestClientBooking.clients?.name || "there") + ",",
        "",
        "Thank you for choosing Concept Cleaning Services.",
        "Our team has completed and internally confirmed your service.",
        "Please review the booking details and sign to acknowledge the service completion:",
        signUrl,
        "",
        "This secure link is valid for 12 hours and can only be completed once.",
        "Thank you."
      ].join("\\n");
      const whatsappUrl = "https://wa.me/" + phone + "?text=" + encodeURIComponent(message);
      if (whatsappWindow) whatsappWindow.location.href = whatsappUrl;
      else window.location.href = whatsappUrl;
      toast.success("Client signature link created. Review and send the WhatsApp message.");
      setRequestClientBooking(null);
    } catch (error: any) {
      whatsappWindow?.close();
      toast.error(error?.message || "Could not create the client signature link.");
    } finally {
      setRequestSending(false);
    }
  };

  const generateInvoice = async (b: any) => {
    if (b.status !== "Completed") {
      toast.error("Only completed bookings can generate invoices");
      return;
    }
    const { data: svc } = await supabase.from("services").select("price_value").eq("name", b.service).single();
    const amount = svc?.price_value ?? 0;
    const invNum = await generateInvoiceNumber();

    const { error } = await supabase.from("invoices").insert({
      invoice_number: invNum,
      booking_id: b.id,
      client_id: b.client_id,
      service: b.service,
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
    if (b.status !== "Completed") {
      toast.error("Only completed bookings can be posted");
      return;
    }
    const params = new URLSearchParams({
      booking_id: b.id, client_id: b.client_id ?? "", service: b.service,
      client_name: (b.clients as any)?.name ?? "", date: b.date,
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
                <th className="text-left p-3 font-medium text-muted-foreground hidden lg:table-cell">Staff</th>
                <th className="text-left p-3 font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading && <tr><td colSpan={7} className="p-4 text-center text-muted-foreground">Loading...</td></tr>}
              {!loading && bookings.length === 0 && <tr><td colSpan={7} className="p-4 text-center text-muted-foreground">No bookings yet.</td></tr>}
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="p-3 font-mono text-xs">{b.booking_number}</td>
                  <td className="p-3">
                    <p className="font-medium">{(b.clients as any)?.name ?? "—"}</p>
                    <p className="text-xs text-muted-foreground">{(b.clients as any)?.phone ?? ""}</p>
                  </td>
                  <td className="p-3 hidden sm:table-cell">{b.service}</td>
                  <td className="p-3 hidden md:table-cell text-muted-foreground">{b.date}{b.time ? ` · ${b.time}` : ""}</td>
                  <td className="p-3">
                    <Select value={b.status} onValueChange={(v) => updateStatus(b.id, v)}>
                      <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["Pending", "Approved", "Completed", "Cancelled"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="p-3 hidden lg:table-cell">
                    <Select value={b.assigned_staff_id ?? ""} onValueChange={(v) => assignStaff(b.id, v)}>
                      <SelectTrigger className="w-28 h-8 text-xs"><SelectValue placeholder="Assign" /></SelectTrigger>
                      <SelectContent>
                        {staffList.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="p-3">
                    <div className="flex gap-1 flex-wrap">
                      <Button variant="ghost" size="sm" className="text-xs" onClick={() => generateInvoice(b)} disabled={b.status !== "Completed"}>
                        <FileText className="w-3.5 h-3.5 mr-1" /> Invoice
                      </Button>
                      <Button variant="ghost" size="sm" className="text-xs" onClick={() => postToPortfolio(b)} disabled={b.status !== "Completed"}>
                        <Images className="w-3.5 h-3.5 mr-1" /> Post
                      </Button>
                      <Button variant="ghost" size="sm" className="text-xs" asChild>
                        <a href={whatsappLink(adminBookingAlert({ name: (b.clients as any)?.name ?? "", phone: (b.clients as any)?.phone ?? "", service: b.service, location: b.location ?? "", date: b.date }))} target="_blank" rel="noopener noreferrer">
                          <MessageCircle className="w-3.5 h-3.5 mr-1" /> WA
                        </a>
                      </Button>
                      {b.status === "Completed" && !b.staff_signature && (
                        <Button variant="outline" size="sm" className="text-xs" onClick={() => beginAdminSignature(b)}>
                          <PenLine className="w-3.5 h-3.5 mr-1" /> Admin Sign
                        </Button>
                      )}
                      {b.status === "Completed" && b.staff_signature && !b.client_signature && (
                        <Button variant="outline" size="sm" className="text-xs" onClick={() => setRequestClientBooking(b)}>
                          <MessageCircle className="w-3.5 h-3.5 mr-1" /> Request Client Signature
                        </Button>
                      )}
                      {b.staff_signature && <span className="text-xs text-emerald-700 inline-flex items-center"><CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Admin signed</span>}
                      {b.client_signature && <span className="text-xs text-emerald-700 inline-flex items-center"><CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Client signed</span>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {adminSignBooking && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="admin-sign-title">
          <div className="w-full max-w-md rounded-xl bg-background p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 id="admin-sign-title" className="font-semibold text-lg">Admin Service Confirmation</h3>
              <Button size="icon" variant="ghost" onClick={() => setAdminSignBooking(null)} aria-label="Close"><X className="h-4 w-4" /></Button>
            </div>
            <p className="text-sm text-muted-foreground">By signing, you confirm that the service for {adminSignBooking.clients?.name || "this client"} has been completed and checked by Concept Cleaning Services.</p>
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">Signing as: {adminName}</span>
              <Button size="sm" variant="ghost" onClick={clearAdminSignature} disabled={adminSignatureSaving}><RotateCcw className="h-3.5 w-3.5 mr-1" /> Clear</Button>
            </div>
            <div className="overflow-hidden rounded-lg border-2 border-dashed bg-white">
              <canvas ref={adminCanvasRef} className="block w-full touch-none" style={{ height: 150 }} onPointerDown={startAdminDrawing} onPointerMove={drawAdminSignature} onPointerUp={() => setAdminDrawing(false)} onPointerCancel={() => setAdminDrawing(false)} />
            </div>
            <p className="text-xs text-muted-foreground text-center">Draw your signature above.</p>
            <Button className="w-full" onClick={saveAdminSignature} disabled={!adminSignatureDrawn || adminSignatureSaving}>
              {adminSignatureSaving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving signature...</> : "Confirm & Sign"}
            </Button>
          </div>
        </div>
      )}

      {requestClientBooking && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="client-request-title">
          <div className="w-full max-w-md rounded-xl bg-background p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 id="client-request-title" className="font-semibold text-lg">Request Client Signature</h3>
              <Button size="icon" variant="ghost" onClick={() => setRequestClientBooking(null)} aria-label="Close"><X className="h-4 w-4" /></Button>
            </div>
            <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">
              <p className="font-semibold inline-flex items-center"><CheckCircle2 className="h-4 w-4 mr-2" /> Admin signature recorded</p>
              <p className="mt-1">The client signing request is now available for {requestClientBooking.clients?.name || "this client"}.</p>
            </div>
            <p className="text-sm text-muted-foreground">Create a secure 12-hour link and open a pre-filled WhatsApp message for the client.</p>
            <Button className="w-full" onClick={sendClientSignatureRequest} disabled={requestSending || !requestClientBooking.clients?.phone}>
              {requestSending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Preparing request...</> : <><MessageCircle className="mr-2 h-4 w-4" /> Continue to WhatsApp</>}
            </Button>
            <Button className="w-full" variant="ghost" onClick={() => setRequestClientBooking(null)} disabled={requestSending}>Not now</Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminBookings;
