import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarClock, CheckCircle2, Clock3, FileText, MessageSquare, Phone, Plus, RefreshCw, UserPlus, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { generateBookingNumber, generateQuotationNumber } from "@/lib/numbering";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type { Tables } from "@/integrations/supabase/types";

type Lead = Tables<"leads">;
type Activity = Tables<"crm_activities">;
type CrmTask = Tables<"crm_tasks">;
type ClientBooking = Tables<"bookings">;
type ClientQuotation = Tables<"quotations">;
type CatalogueService = Pick<Tables<"services">, "id" | "name" | "description" | "price_value">;

const ACTIVITY_TYPES = ["call", "whatsapp", "sms", "email", "meeting", "note", "quotation", "booking", "follow_up", "complaint", "other"] as const;
const TASK_TYPES = ["follow_up", "call", "whatsapp", "email", "meeting", "quotation", "booking", "payment", "complaint", "other"] as const;
const PRIORITIES = ["low", "normal", "high", "urgent"] as const;
const STATUSES = ["new", "contacted", "qualified", "proposal", "negotiation", "won", "lost"] as const;

const LeadDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [lead, setLead] = useState<Lead | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [tasks, setTasks] = useState<CrmTask[]>([]);
  const [clientBookings, setClientBookings] = useState<ClientBooking[]>([]);
  const [clientQuotations, setClientQuotations] = useState<ClientQuotation[]>([]);
  const [serviceCatalog, setServiceCatalog] = useState<CatalogueService[]>([]);
  const [quotationOpen, setQuotationOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [commercialSaving, setCommercialSaving] = useState(false);
  const [quotationForm, setQuotationForm] = useState({ serviceId: "", quantity: "1", validUntil: "", notes: "" });
  const [bookingForm, setBookingForm] = useState({ serviceId: "", date: "", time: "", location: "", notes: "" });
  const [loading, setLoading] = useState(true);
  const [activitySaving, setActivitySaving] = useState(false);
  const [taskSaving, setTaskSaving] = useState(false);
  const [converting, setConverting] = useState(false);
  const [activityForm, setActivityForm] = useState({ activity_type: "call", subject: "", description: "", outcome: "" });
  const [taskForm, setTaskForm] = useState({ title: "", description: "", task_type: "follow_up", priority: "normal", due_at: "" });

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    const [leadResult, activityResult, taskResult] = await Promise.all([
      supabase.from("leads").select("*").eq("id", id).maybeSingle(),
      supabase.from("crm_activities").select("*").eq("lead_id", id).order("activity_date", { ascending: false }),
      supabase.from("crm_tasks").select("*").eq("lead_id", id).order("due_at", { ascending: true, nullsFirst: false }),
    ]);
    if (leadResult.error || activityResult.error || taskResult.error) {
      const error = leadResult.error || activityResult.error || taskResult.error;
      toast.error("Unable to load lead details", { description: error?.message });
    }
    setLead(leadResult.data ?? null);
    setActivities(activityResult.data ?? []);
    setTasks(taskResult.data ?? []);
    const clientId = leadResult.data?.converted_client_id;
    if (clientId) {
      const [bookingResult, quotationResult] = await Promise.all([
        supabase.from("bookings").select("*").eq("client_id", clientId).order("created_at", { ascending: false }),
        supabase.from("quotations").select("*").eq("client_id", clientId).order("created_at", { ascending: false }),
      ]);
      setClientBookings(bookingResult.data ?? []);
      setClientQuotations(quotationResult.data ?? []);
    } else {
      setClientBookings([]);
      setClientQuotations([]);
    }
    setLoading(false);
  }, [id]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    let active = true;
    void supabase.from("services").select("id, name, description, price_value").eq("is_active", true).order("name")
      .then(({ data, error }) => {
        if (!active) return;
        if (error) toast.error("Unable to load service catalogue", { description: error.message });
        setServiceCatalog(data ?? []);
      });
    return () => { active = false; };
  }, []);

  const openTasks = useMemo(() => tasks.filter((task) => task.status === "pending" || task.status === "in_progress"), [tasks]);

  const updateStatus = async (status: string) => {
    if (!lead) return;
    const { error } = await supabase.from("leads").update({ status }).eq("id", lead.id);
    if (error) {
      toast.error("Unable to update lead status", { description: error.message });
      return;
    }
    setLead({ ...lead, status });
    toast.success("Lead status updated.");
  };

  const convertToClient = async () => {
    if (!lead || lead.status === "converted") return;
    if (!lead.phone?.trim() && !lead.whatsapp_number?.trim() && !lead.email?.trim()) {
      toast.error("Add a phone number, WhatsApp number or email before converting this lead.");
      return;
    }
    setConverting(true);
    const { data, error } = await supabase.rpc("convert_lead_to_client", { p_lead_id: lead.id });
    setConverting(false);
    if (error) {
      toast.error("Lead conversion failed", { description: error.message });
      return;
    }
    const conversion = Array.isArray(data) ? data[0] : data;
    toast.success(conversion?.client_created ? "New client created and linked." : "Existing client matched and linked.");
    await load();
  };

  const selectedQuotationService = serviceCatalog.find((service) => service.id === quotationForm.serviceId);
  const quotationQuantity = Math.max(1, Math.floor(Number(quotationForm.quantity) || 1));
  const quotationTotal = selectedQuotationService ? Number(selectedQuotationService.price_value) * quotationQuantity : 0;

  const createQuotation = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!lead?.converted_client_id || !selectedQuotationService) {
      toast.error("Convert this lead and select a valid service first.");
      return;
    }
    setCommercialSaving(true);
    try {
      const quotationNumber = await generateQuotationNumber();
      const { error } = await supabase.from("quotations").insert({
        quotation_number: quotationNumber,
        client_id: lead.converted_client_id,
        items: [{
          service_id: selectedQuotationService.id,
          name: selectedQuotationService.name,
          description: selectedQuotationService.description,
          quantity: quotationQuantity,
          unitPrice: Number(selectedQuotationService.price_value),
          total: quotationTotal,
        }],
        total_amount: quotationTotal,
        status: "Draft",
        approval_status: "Pending",
        valid_until: quotationForm.validUntil || null,
        notes: quotationForm.notes.trim() || null,
      });
      if (error) throw error;
      await supabase.from("crm_activities").insert({
        client_id: lead.converted_client_id, lead_id: lead.id, activity_type: "quotation",
        subject: `Quotation ${quotationNumber} created`,
        description: `${selectedQuotationService.name} × ${quotationQuantity} · KES ${quotationTotal.toLocaleString()}`,
        created_by: user?.id ?? null,
      });
      toast.success(`Quotation ${quotationNumber} created and linked to the client.`);
      setQuotationOpen(false);
      setQuotationForm({ serviceId: "", quantity: "1", validUntil: "", notes: "" });
      await load();
    } catch (error: any) {
      toast.error("Unable to create quotation", { description: error.message });
    } finally {
      setCommercialSaving(false);
    }
  };

  const createBooking = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!lead?.converted_client_id || !bookingForm.serviceId || !bookingForm.date) {
      toast.error("Select a service and booking date.");
      return;
    }
    const service = serviceCatalog.find((item) => item.id === bookingForm.serviceId);
    if (!service) {
      toast.error("The selected service is no longer available.");
      return;
    }
    setCommercialSaving(true);
    try {
      const bookingNumber = await generateBookingNumber();
      const price = Number(service.price_value) || 0;
      const { data: createdBooking, error } = await supabase.from("bookings").insert({
        booking_number: bookingNumber,
        client_id: lead.converted_client_id,
        service: service.name,
        services: [{ name: service.name, description: service.description, quantity: 1, unitPrice: price }],
        date: bookingForm.date,
        time: bookingForm.time.trim() || null,
        location: bookingForm.location.trim() || lead.location || null,
        notes: bookingForm.notes.trim() || null,
        status: "Pending",
        subtotal: price,
        discount: 0,
        transport: 0,
        total: price,
        payment_method: "pay-after",
        tracker_stage: "Received",
        tracker_events: [{ stage: "Received", at: new Date().toISOString() }],
      }).select("id").single();
      if (error) throw error;
      const { error: leadUpdateError } = await supabase.from("leads")
        .update({ booking_id: createdBooking.id }).eq("id", lead.id);
      if (leadUpdateError) throw leadUpdateError;
      await supabase.from("crm_activities").insert({
        client_id: lead.converted_client_id, lead_id: lead.id, activity_type: "booking",
        subject: `Booking ${bookingNumber} created`,
        description: `${service.name} · ${bookingForm.date} · KES ${price.toLocaleString()}`,
        created_by: user?.id ?? null,
      });
      toast.success(`Booking ${bookingNumber} created and linked to the client.`);
      setBookingOpen(false);
      setBookingForm({ serviceId: "", date: "", time: "", location: lead.location ?? "", notes: "" });
      await load();
    } catch (error: any) {
      toast.error("Unable to create booking", { description: error.message });
    } finally {
      setCommercialSaving(false);
    }
  };

  const addActivity = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!id || !activityForm.subject.trim()) return;
    setActivitySaving(true);
    const { error } = await supabase.from("crm_activities").insert({
      lead_id: id,
      activity_type: activityForm.activity_type,
      subject: activityForm.subject.trim(),
      description: activityForm.description.trim() || null,
      outcome: activityForm.outcome.trim() || null,
      created_by: user?.id ?? null,
    });
    setActivitySaving(false);
    if (error) {
      toast.error("Unable to save contact history", { description: error.message });
      return;
    }
    setActivityForm({ activity_type: "call", subject: "", description: "", outcome: "" });
    toast.success("Contact activity recorded.");
    await load();
  };

  const addTask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!id || !taskForm.title.trim()) return;
    setTaskSaving(true);
    const { error } = await supabase.from("crm_tasks").insert({
      lead_id: id,
      title: taskForm.title.trim(),
      description: taskForm.description.trim() || null,
      task_type: taskForm.task_type,
      priority: taskForm.priority,
      due_at: taskForm.due_at ? new Date(taskForm.due_at).toISOString() : null,
      assigned_to: user?.id ?? null,
      created_by: user?.id ?? null,
    });
    setTaskSaving(false);
    if (error) {
      toast.error("Unable to create follow-up", { description: error.message });
      return;
    }
    setTaskForm({ title: "", description: "", task_type: "follow_up", priority: "normal", due_at: "" });
    toast.success("Follow-up task created.");
    await load();
  };

  const updateTask = async (task: CrmTask, status: "pending" | "in_progress" | "completed" | "cancelled") => {
    const { error } = await supabase.from("crm_tasks").update({
      status,
      completed_at: status === "completed" ? new Date().toISOString() : null,
    }).eq("id", task.id);
    if (error) {
      toast.error("Unable to update task", { description: error.message });
      return;
    }
    setTasks((current) => current.map((item) => item.id === task.id ? { ...item, status, completed_at: status === "completed" ? new Date().toISOString() : null } : item));
    toast.success(status === "completed" ? "Follow-up completed." : "Task updated.");
  };

  if (!id) return <Navigate to="/admin/leads" replace />;
  if (loading) return <div className="py-16 text-center text-sm text-muted-foreground">Loading lead record…</div>;
  if (!lead) return <div className="space-y-4"><Button asChild variant="outline"><Link to="/admin/leads"><ArrowLeft className="mr-2 h-4 w-4" />Back to leads</Link></Button><p className="text-sm text-muted-foreground">This lead could not be found or you do not have permission to view it.</p></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <Button asChild variant="ghost" size="sm"><Link to="/admin/leads"><ArrowLeft className="mr-2 h-4 w-4" />All leads</Link></Button>
          <div><p className="text-xs text-muted-foreground">{lead.lead_code}</p><h1 className="text-2xl font-bold">{lead.full_name}</h1><p className="text-sm text-muted-foreground">Created {new Date(lead.created_at).toLocaleString()}</p></div>
        </div>
        <div className="flex flex-wrap items-center gap-2"><Badge variant="outline" className="capitalize">{lead.priority} priority</Badge>{lead.status === "converted" ? <Badge className="bg-green-100 text-green-700">Converted</Badge> : <><select aria-label="Lead status" className="h-10 rounded-md border border-input bg-background px-3 text-sm capitalize" value={lead.status} onChange={(event) => void updateStatus(event.target.value)}>{STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}</select><Button size="sm" onClick={() => void convertToClient()} disabled={converting}><UserPlus className="mr-2 h-4 w-4" />{converting ? "Converting…" : "Convert to client"}</Button></>}</div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.9fr)]">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><UserRound className="h-4 w-4" />Lead information</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div><p className="text-xs text-muted-foreground">Phone</p><p className="font-medium">{lead.phone || "Not provided"}</p></div>
            <div><p className="text-xs text-muted-foreground">WhatsApp</p><p className="font-medium">{lead.whatsapp_number || "Not provided"}</p></div>
            <div><p className="text-xs text-muted-foreground">Email</p><p className="font-medium break-all">{lead.email || "Not provided"}</p></div>
            <div><p className="text-xs text-muted-foreground">Location</p><p className="font-medium">{lead.location || "Not provided"}</p></div>
            <div><p className="text-xs text-muted-foreground">Service interest</p><p className="font-medium">{lead.service_interest || "Not specified"}</p></div>
            <div><p className="text-xs text-muted-foreground">Lead source</p><p className="font-medium capitalize">{lead.source.replaceAll("_", " ")}</p></div>
            <div><p className="text-xs text-muted-foreground">Estimated value</p><p className="font-semibold tabular-nums">{Number(lead.estimated_value).toLocaleString("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 0 })}</p></div>
            <div><p className="text-xs text-muted-foreground">Assigned to</p><p className="font-medium">{lead.assigned_to === user?.id ? "You" : lead.assigned_to || "Unassigned"}</p></div>
            {lead.converted_client_id && <div className="sm:col-span-2"><p className="text-xs text-muted-foreground">Linked client record</p><p className="font-medium break-all">{lead.converted_client_id}</p><Link className="text-sm text-primary hover:underline" to="/admin/clients">Open client records</Link></div>}
            {lead.notes && <div className="sm:col-span-2"><p className="text-xs text-muted-foreground">Initial notes</p><p className="whitespace-pre-wrap text-sm">{lead.notes}</p></div>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Plus className="h-4 w-4" />Record a contact</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={addActivity} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <select aria-label="Contact type" className="h-10 rounded-md border border-input bg-background px-3 text-sm capitalize" value={activityForm.activity_type} onChange={(event) => setActivityForm({ ...activityForm, activity_type: event.target.value })}>{ACTIVITY_TYPES.map((type) => <option key={type} value={type}>{type.replaceAll("_", " ")}</option>)}</select>
                <Input value={activityForm.subject} onChange={(event) => setActivityForm({ ...activityForm, subject: event.target.value })} placeholder="Subject / outcome title" required />
              </div>
              <Textarea value={activityForm.description} onChange={(event) => setActivityForm({ ...activityForm, description: event.target.value })} placeholder="What was discussed?" rows={3} />
              <Input value={activityForm.outcome} onChange={(event) => setActivityForm({ ...activityForm, outcome: event.target.value })} placeholder="Outcome / next step" />
              <Button type="submit" disabled={activitySaving || !activityForm.subject.trim()} className="w-full">{activitySaving ? "Saving…" : "Save contact history"}</Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {lead.converted_client_id && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle className="text-base">Client sales & bookings</CardTitle>
              <div className="flex flex-wrap gap-2">
                <Dialog open={quotationOpen} onOpenChange={setQuotationOpen}>
                  <DialogTrigger asChild><Button size="sm" variant="outline"><FileText className="mr-2 h-4 w-4" />Create quotation</Button></DialogTrigger>
                  <DialogContent>
                    <DialogHeader><DialogTitle>New client quotation</DialogTitle></DialogHeader>
                    <form onSubmit={createQuotation} className="space-y-3">
                      <label className="block space-y-1 text-sm"><span>Service</span><select className="h-10 w-full rounded-md border border-input bg-background px-3" value={quotationForm.serviceId} onChange={(event) => setQuotationForm({ ...quotationForm, serviceId: event.target.value })} required><option value="">Select a service</option>{serviceCatalog.map((service) => <option key={service.id} value={service.id}>{service.name} · KES {Number(service.price_value).toLocaleString()}</option>)}</select></label>
                      <label className="block space-y-1 text-sm"><span>Quantity</span><Input type="number" min="1" step="1" value={quotationForm.quantity} onChange={(event) => setQuotationForm({ ...quotationForm, quantity: event.target.value })} required /></label>
                      <p className="text-sm font-semibold">Quotation total: KES {quotationTotal.toLocaleString()}</p>
                      <label className="block space-y-1 text-sm"><span>Valid until</span><Input type="date" value={quotationForm.validUntil} onChange={(event) => setQuotationForm({ ...quotationForm, validUntil: event.target.value })} /></label>
                      <Textarea value={quotationForm.notes} onChange={(event) => setQuotationForm({ ...quotationForm, notes: event.target.value })} placeholder="Quotation notes or scope" rows={3} />
                      <Button type="submit" className="w-full" disabled={commercialSaving || !selectedQuotationService}>{commercialSaving ? "Creating…" : "Create draft quotation"}</Button>
                    </form>
                  </DialogContent>
                </Dialog>
                <Dialog open={bookingOpen} onOpenChange={(open) => {
                  setBookingOpen(open);
                  if (open) setBookingForm((current) => ({ ...current, location: current.location || lead.location || "" }));
                }}>
                  <DialogTrigger asChild><Button size="sm"><CalendarClock className="mr-2 h-4 w-4" />Create booking</Button></DialogTrigger>
                  <DialogContent>
                    <DialogHeader><DialogTitle>New client booking</DialogTitle></DialogHeader>
                    <form onSubmit={createBooking} className="space-y-3">
                      <label className="block space-y-1 text-sm"><span>Service</span><select className="h-10 w-full rounded-md border border-input bg-background px-3" value={bookingForm.serviceId} onChange={(event) => setBookingForm({ ...bookingForm, serviceId: event.target.value })} required><option value="">Select a service</option>{serviceCatalog.map((service) => <option key={service.id} value={service.id}>{service.name} · KES {Number(service.price_value).toLocaleString()}</option>)}</select></label>
                      <label className="block space-y-1 text-sm"><span>Booking date</span><Input type="date" min={new Date().toISOString().slice(0, 10)} value={bookingForm.date} onChange={(event) => setBookingForm({ ...bookingForm, date: event.target.value })} required /></label>
                      <label className="block space-y-1 text-sm"><span>Time</span><Input value={bookingForm.time} onChange={(event) => setBookingForm({ ...bookingForm, time: event.target.value })} placeholder="e.g. 9:00 AM" /></label>
                      <label className="block space-y-1 text-sm"><span>Service location</span><Input value={bookingForm.location} onChange={(event) => setBookingForm({ ...bookingForm, location: event.target.value })} placeholder="Client location" /></label>
                      <Textarea value={bookingForm.notes} onChange={(event) => setBookingForm({ ...bookingForm, notes: event.target.value })} placeholder="Booking instructions" rows={3} />
                      <Button type="submit" className="w-full" disabled={commercialSaving || !bookingForm.serviceId || !bookingForm.date}>{commercialSaving ? "Creating…" : "Create pending booking"}</Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="mb-2 text-xs font-semibold text-muted-foreground">Quotations</p>
              {clientQuotations.length === 0 ? <p className="text-sm text-muted-foreground">No quotations linked to this client yet.</p> : <div className="space-y-2">{clientQuotations.map((quotation) => <div key={quotation.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"><div><p className="font-medium">{quotation.quotation_number}</p><p className="text-xs text-muted-foreground">{quotation.status} · {quotation.approval_status}{quotation.valid_until ? ` · Valid until ${quotation.valid_until}` : ""}</p></div><p className="font-semibold tabular-nums">KES {Number(quotation.total_amount).toLocaleString()}</p></div>)}</div>}
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold text-muted-foreground">Bookings</p>
              {clientBookings.length === 0 ? <p className="text-sm text-muted-foreground">No bookings linked to this client yet.</p> : <div className="space-y-2">{clientBookings.map((booking) => <div key={booking.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"><div><p className="font-medium">{booking.booking_number} · {booking.service}</p><p className="text-xs text-muted-foreground">{booking.date}{booking.time ? ` · ${booking.time}` : ""} · {booking.status}</p></div><p className="font-semibold tabular-nums">KES {Number(booking.total ?? booking.subtotal ?? 0).toLocaleString()}</p></div>)}</div>}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><CalendarClock className="h-4 w-4" />Create follow-up task</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={addTask} className="space-y-3">
              <Input value={taskForm.title} onChange={(event) => setTaskForm({ ...taskForm, title: event.target.value })} placeholder="e.g. Call client to confirm quotation" required />
              <Textarea value={taskForm.description} onChange={(event) => setTaskForm({ ...taskForm, description: event.target.value })} placeholder="Task details" rows={2} />
              <div className="grid gap-3 sm:grid-cols-2">
                <select aria-label="Task type" className="h-10 rounded-md border border-input bg-background px-3 text-sm capitalize" value={taskForm.task_type} onChange={(event) => setTaskForm({ ...taskForm, task_type: event.target.value })}>{TASK_TYPES.map((type) => <option key={type} value={type}>{type.replaceAll("_", " ")}</option>)}</select>
                <select aria-label="Task priority" className="h-10 rounded-md border border-input bg-background px-3 text-sm capitalize" value={taskForm.priority} onChange={(event) => setTaskForm({ ...taskForm, priority: event.target.value })}>{PRIORITIES.map((priority) => <option key={priority} value={priority}>{priority}</option>)}</select>
                <Input aria-label="Follow-up due date" type="datetime-local" value={taskForm.due_at} onChange={(event) => setTaskForm({ ...taskForm, due_at: event.target.value })} className="sm:col-span-2" />
              </div>
              <Button type="submit" disabled={taskSaving || !taskForm.title.trim()} className="w-full">{taskSaving ? "Saving…" : "Create follow-up"}</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center justify-between text-base"><span className="flex items-center gap-2"><Clock3 className="h-4 w-4" />Follow-up tasks</span><Badge variant="secondary">{openTasks.length} open</Badge></CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {tasks.length === 0 ? <p className="text-sm text-muted-foreground">No follow-up tasks recorded yet.</p> : tasks.map((task) => (
              <div key={task.id} className="rounded-lg border p-3">
                <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-medium">{task.title}</p><p className="text-xs text-muted-foreground capitalize">{task.task_type.replaceAll("_", " ")} · {task.priority} priority</p></div><Badge variant={task.status === "completed" ? "default" : "outline"} className="capitalize">{task.status.replaceAll("_", " ")}</Badge></div>
                {task.description && <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{task.description}</p>}
                {task.due_at && <p className="mt-2 text-xs text-muted-foreground">Due {new Date(task.due_at).toLocaleString()}</p>}
                {task.status !== "completed" && task.status !== "cancelled" && <div className="mt-3 flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => void updateTask(task, task.status === "pending" ? "in_progress" : "pending")}>{task.status === "pending" ? "Start task" : "Reopen"}</Button><Button size="sm" onClick={() => void updateTask(task, "completed")}><CheckCircle2 className="mr-1 h-3.5 w-3.5" />Complete</Button></div>}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="flex items-center justify-between text-base"><span className="flex items-center gap-2"><MessageSquare className="h-4 w-4" />Contact history</span><Button size="sm" variant="ghost" onClick={() => void load()}><RefreshCw className="mr-1 h-3.5 w-3.5" />Refresh</Button></CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {activities.length === 0 ? <p className="text-sm text-muted-foreground">No contact activity has been recorded yet.</p> : activities.map((activity) => (
            <div key={activity.id} className="flex gap-3 border-b pb-3 last:border-0 last:pb-0">
              <div className="mt-0.5 rounded-full bg-muted p-2">{activity.activity_type === "call" ? <Phone className="h-4 w-4" /> : <MessageSquare className="h-4 w-4" />}</div>
              <div className="min-w-0 flex-1"><div className="flex flex-wrap justify-between gap-2"><p className="font-medium">{activity.subject}</p><p className="text-xs text-muted-foreground">{new Date(activity.activity_date).toLocaleString()}</p></div><p className="text-xs capitalize text-muted-foreground">{activity.activity_type.replaceAll("_", " ")}</p>{activity.description && <p className="mt-1 whitespace-pre-wrap text-sm">{activity.description}</p>}{activity.outcome && <p className="mt-1 text-sm text-muted-foreground">Outcome: {activity.outcome}</p>}</div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};

export default LeadDetail;
