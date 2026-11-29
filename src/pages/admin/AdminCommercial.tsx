import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Building2, CalendarDays, ClipboardList, RefreshCw, Search } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";

type CommercialLead = {
  id: string; lead_code: string; full_name: string; phone: string | null; email: string | null;
  location: string | null; service_interest: string | null; status: string; priority: string;
  estimated_value: number | null; notes: string | null; created_at: string;
};

const PIPELINE = ["new", "contacted", "qualified", "proposal", "negotiation", "won", "lost"];
const statusStyle: Record<string, string> = {
  new: "bg-blue-100 text-blue-800", contacted: "bg-sky-100 text-sky-800",
  qualified: "bg-emerald-100 text-emerald-800", proposal: "bg-amber-100 text-amber-800",
  negotiation: "bg-orange-100 text-orange-800", won: "bg-green-100 text-green-800",
  lost: "bg-red-100 text-red-800", converted: "bg-green-100 text-green-800",
};

const AdminCommercial = () => {
  const [leads, setLeads] = useState<CommercialLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [stage, setStage] = useState("active");

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from("leads").select("*").ilike("service_interest", "Commercial - %").order("created_at", { ascending: false });
    if (error) {
      toast.error("Unable to load commercial enquiries", { description: error.message });
      setLeads([]);
    } else setLeads((data ?? []) as CommercialLead[]);
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const counts = useMemo(() => ({
    total: leads.length,
    new: leads.filter((lead) => lead.status === "new").length,
    proposal: leads.filter((lead) => lead.status === "proposal" || lead.status === "negotiation").length,
    won: leads.filter((lead) => lead.status === "won" || lead.status === "converted").length,
  }), [leads]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((lead) => {
      const matchesText = !q || [lead.full_name, lead.lead_code, lead.phone ?? "", lead.email ?? "", lead.location ?? "", lead.service_interest ?? "", lead.notes ?? ""].some((v) => v.toLowerCase().includes(q));
      const matchesStage = stage === "all" || (stage === "active" ? !["won", "lost", "converted"].includes(lead.status) : lead.status === stage);
      return matchesText && matchesStage;
    });
  }, [leads, search, stage]);

  const updateStatus = async (lead: CommercialLead, status: string) => {
    const { error } = await supabase.from("leads").update({ status }).eq("id", lead.id);
    if (error) {
      toast.error("Unable to update commercial enquiry", { description: error.message });
      return;
    }
    setLeads((current) => current.map((item) => item.id === lead.id ? { ...item, status } : item));
    toast.success("Commercial pipeline stage updated.");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold">Commercial Accounts</h1><p className="text-sm text-muted-foreground">Manage one-time projects, recurring cleaning contracts and concierge enquiries.</p></div>
        <Button variant="outline" onClick={() => void load()} disabled={loading}><RefreshCw className="mr-2 h-4 w-4" />Refresh</Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total commercial enquiries", value: counts.total, icon: Building2 },
          { label: "New enquiries", value: counts.new, icon: ClipboardList },
          { label: "Proposal / negotiation", value: counts.proposal, icon: CalendarDays },
          { label: "Won / converted", value: counts.won, icon: Building2 },
        ].map((item) => <Card key={item.label}><CardContent className="flex items-center gap-3 p-4"><div className="rounded-lg bg-muted p-2"><item.icon className="h-5 w-5" /></div><div><p className="text-2xl font-semibold tabular-nums">{item.value}</p><p className="text-xs text-muted-foreground">{item.label}</p></div></CardContent></Card>)}
      </div>

      <Card><CardContent className="space-y-4 p-4">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" placeholder="Search company contact, location, service or notes…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <Select value={stage} onValueChange={setStage}><SelectTrigger className="sm:w-52"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="active">Active pipeline</SelectItem><SelectItem value="all">All stages</SelectItem>{PIPELINE.map((value) => <SelectItem key={value} value={value} className="capitalize">{value}</SelectItem>)}<SelectItem value="converted">Converted</SelectItem></SelectContent></Select>
        </div>

        {loading ? <p className="py-10 text-center text-sm text-muted-foreground">Loading commercial enquiries…</p> : filtered.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">{leads.length ? "No enquiries match these filters." : "No commercial enquiries received yet. Website submissions will appear here."}</p> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-sm">
            <thead><tr className="border-b text-left text-xs text-muted-foreground"><th className="p-3 font-medium">Business / contact</th><th className="p-3 font-medium">Engagement</th><th className="p-3 font-medium">Contact</th><th className="p-3 font-medium">Location</th><th className="p-3 font-medium">Enquiry date</th><th className="p-3 font-medium">Pipeline stage</th></tr></thead>
            <tbody className="divide-y">{filtered.map((lead) => <tr key={lead.id} className="align-top">
              <td className="p-3"><Link className="font-medium text-primary hover:underline" to={`/admin/leads/${lead.id}`}>{lead.full_name}</Link><p className="text-xs text-muted-foreground">{lead.lead_code}</p></td>
              <td className="p-3"><p>{(lead.service_interest ?? "").replace("Commercial - ", "")}</p><Badge variant="outline" className="mt-1 capitalize">{lead.priority} priority</Badge></td>
              <td className="p-3"><p>{lead.phone ?? "—"}</p><p className="text-xs text-muted-foreground">{lead.email ?? ""}</p></td>
              <td className="p-3">{lead.location ?? "—"}</td>
              <td className="p-3 text-muted-foreground">{new Date(lead.created_at).toLocaleDateString()}</td>
              <td className="p-3"><Select value={lead.status} onValueChange={(value) => void updateStatus(lead, value)}><SelectTrigger className="h-8 w-36 capitalize"><SelectValue /></SelectTrigger><SelectContent>{PIPELINE.map((value) => <SelectItem key={value} value={value} className="capitalize">{value}</SelectItem>)}{lead.status === "converted" && <SelectItem value="converted">Converted</SelectItem>}</SelectContent></Select></td>
            </tr>)}</tbody>
          </table></div>
        )}
      </CardContent></Card>
      <p className="text-xs text-muted-foreground">Enquiries are stored in the existing CRM leads pipeline. This workspace does not yet create signed contracts, recurring schedules or service-level agreements; those require a dedicated contract data model and approval of the target database schema.</p>
    </div>
  );
};

export default AdminCommercial;
