import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Plus, Search, Users, UserCheck, Clock3, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type { Tables } from "@/integrations/supabase/types";

type Lead = Tables<"leads">;
const STATUSES = ["new", "contacted", "qualified", "proposal", "negotiation", "won", "lost"] as const;
const SOURCES = ["website", "whatsapp", "facebook", "instagram", "google", "referral", "agent", "walk_in", "phone", "other"] as const;
const PRIORITIES = ["low", "normal", "high", "urgent"] as const;
const statusClass: Record<string, string> = {
  new: "bg-blue-100 text-blue-700", contacted: "bg-sky-100 text-sky-700",
  qualified: "bg-emerald-100 text-emerald-700", proposal: "bg-amber-100 text-amber-700",
  negotiation: "bg-orange-100 text-orange-700", won: "bg-green-100 text-green-700",
  lost: "bg-red-100 text-red-700",
};
const initialForm = {
  full_name: "", phone: "", whatsapp_number: "", email: "", location: "",
  service_interest: "", source: "website", priority: "normal", estimated_value: "", notes: "",
};

const AdminLeads = () => {
  const { user } = useAuth();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(initialForm);

  const loadLeads = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from("leads").select("*").order("created_at", { ascending: false });
    if (error) {
      toast.error("Unable to load leads", { description: error.message });
      setLeads([]);
    } else {
      setLeads(data ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => { void loadLeads(); }, [loadLeads]);

  const filteredLeads = useMemo(() => {
    const query = search.trim().toLowerCase();
    return leads.filter((lead) => {
      const matchesQuery = !query || [lead.lead_code, lead.full_name, lead.phone ?? "", lead.email ?? "", lead.location ?? "", lead.service_interest ?? ""]
        .some((value) => value.toLowerCase().includes(query));
      return matchesQuery && (statusFilter === "all" || lead.status === statusFilter);
    });
  }, [leads, search, statusFilter]);

  const stats = useMemo(() => ({
    total: leads.length,
    new: leads.filter((lead) => lead.status === "new").length,
    qualified: leads.filter((lead) => lead.status === "qualified").length,
    converted: leads.filter((lead) => lead.status === "converted").length,
  }), [leads]);

  const createLead = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.full_name.trim()) {
      toast.error("Enter the lead's name.");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("leads").insert({
      full_name: form.full_name.trim(),
      phone: form.phone.trim() || null,
      whatsapp_number: form.whatsapp_number.trim() || null,
      email: form.email.trim() || null,
      location: form.location.trim() || null,
      service_interest: form.service_interest.trim() || null,
      source: form.source,
      priority: form.priority,
      estimated_value: Number(form.estimated_value) || 0,
      notes: form.notes.trim() || null,
      created_by: user?.id ?? null,
      assigned_to: user?.id ?? null,
    });
    setSaving(false);
    if (error) {
      toast.error("Unable to create lead", { description: error.message });
      return;
    }
    toast.success("Lead added to CRM.");
    setForm(initialForm);
    setDialogOpen(false);
    await loadLeads();
  };

  const updateStatus = async (lead: Lead, status: string) => {
    const { error } = await supabase.from("leads").update({ status }).eq("id", lead.id);
    if (error) {
      toast.error("Unable to update lead", { description: error.message });
      return;
    }
    setLeads((current) => current.map((item) => item.id === lead.id ? { ...item, status } : item));
    toast.success("Lead status updated.");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Sales Leads</h1>
          <p className="text-sm text-muted-foreground">Manage enquiries and prospects before they become clients.</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" />New Lead</Button></DialogTrigger>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader><DialogTitle>Create a sales lead</DialogTitle></DialogHeader>
            <form onSubmit={createLead} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1"><label className="text-sm font-medium">Full name *</label><Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required /></div>
                <div className="space-y-1"><label className="text-sm font-medium">Phone</label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                <div className="space-y-1"><label className="text-sm font-medium">WhatsApp</label><Input value={form.whatsapp_number} onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })} /></div>
                <div className="space-y-1"><label className="text-sm font-medium">Email</label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                <div className="space-y-1"><label className="text-sm font-medium">Location</label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Area or estate" /></div>
                <div className="space-y-1"><label className="text-sm font-medium">Service interest</label><Input value={form.service_interest} onChange={(e) => setForm({ ...form, service_interest: e.target.value })} placeholder="e.g. Sofa cleaning" /></div>
                <div className="space-y-1"><label className="text-sm font-medium">Source</label><select className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>{SOURCES.map((source) => <option key={source} value={source}>{source.replaceAll("_", " ")}</option>)}</select></div>
                <div className="space-y-1"><label className="text-sm font-medium">Priority</label><select className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>{PRIORITIES.map((priority) => <option key={priority} value={priority}>{priority}</option>)}</select></div>
                <div className="space-y-1 sm:col-span-2"><label className="text-sm font-medium">Estimated value (KES)</label><Input type="number" min="0" value={form.estimated_value} onChange={(e) => setForm({ ...form, estimated_value: e.target.value })} /></div>
                <div className="space-y-1 sm:col-span-2"><label className="text-sm font-medium">Notes</label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={3} /></div>
              </div>
              <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save Lead"}</Button></div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total leads", value: stats.total, icon: Users },
          { label: "New enquiries", value: stats.new, icon: Clock3 },
          { label: "Qualified", value: stats.qualified, icon: UserCheck },
          { label: "Converted", value: stats.converted, icon: TrendingUp },
        ].map((stat) => <Card key={stat.label}><CardContent className="flex items-center gap-3 p-4"><div className="rounded-lg bg-muted p-2"><stat.icon className="h-5 w-5" /></div><div><p className="text-2xl font-semibold">{stat.value}</p><p className="text-xs text-muted-foreground">{stat.label}</p></div></CardContent></Card>)}
      </div>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">Lead pipeline</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" placeholder="Search name, phone, lead code or service…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
            <select className="h-10 rounded-md border border-input bg-background px-3 text-sm sm:w-48" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option value="all">All statuses</option>{[...STATUSES, "converted"].map((status) => <option key={status} value={status}>{status}</option>)}</select>
          </div>
          {loading ? <p className="py-10 text-center text-sm text-muted-foreground">Loading leads…</p> : filteredLeads.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">{leads.length ? "No leads match your filters." : "No leads yet. Add your first enquiry to begin the pipeline."}</p> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead><tr className="border-b text-left text-xs text-muted-foreground"><th className="px-3 py-3 font-medium">Lead</th><th className="px-3 py-3 font-medium">Contact</th><th className="px-3 py-3 font-medium">Service / Location</th><th className="px-3 py-3 font-medium">Value</th><th className="px-3 py-3 font-medium">Priority</th><th className="px-3 py-3 font-medium">Status</th></tr></thead>
                <tbody className="divide-y">
                  {filteredLeads.map((lead) => <tr key={lead.id} className="align-top">
                    <td className="px-3 py-3"><Link className="font-medium text-primary hover:underline" to={`/admin/leads/${lead.id}`}>{lead.full_name}</Link><p className="text-xs text-muted-foreground">{lead.lead_code} · {new Date(lead.created_at).toLocaleDateString()}</p></td>
                    <td className="px-3 py-3"><p>{lead.phone || "—"}</p><p className="text-xs text-muted-foreground">{lead.email || lead.whatsapp_number || ""}</p></td>
                    <td className="px-3 py-3"><p>{lead.service_interest || "Not specified"}</p><p className="text-xs text-muted-foreground">{lead.location || "—"}</p></td>
                    <td className="px-3 py-3 tabular-nums">{Number(lead.estimated_value).toLocaleString("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 0 })}</td>
                    <td className="px-3 py-3"><Badge variant="outline" className="capitalize">{lead.priority}</Badge></td>
                    <td className="px-3 py-3">{lead.status === "converted" ? <Badge className="bg-green-100 text-green-700">Converted</Badge> : <select aria-label={`Status for ${lead.full_name}`} className={`rounded-md border border-input bg-background px-2 py-1.5 text-xs capitalize ${statusClass[lead.status] || ""}`} value={lead.status} onChange={(e) => void updateStatus(lead, e.target.value)}>{STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}</select>}</td>
                  </tr>)}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminLeads;
