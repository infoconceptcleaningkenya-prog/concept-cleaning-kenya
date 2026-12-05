import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, EyeOff, RefreshCw, Search, Star } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Feedback = {
  id: string;
  booking_id: string | null;
  client_name: string;
  rating: number;
  comment: string | null;
  service_name: string | null;
  source: string;
  is_complaint: boolean;
  public_display_consent: boolean;
  publication_status: string;
  is_featured: boolean;
  created_at: string;
};

const AdminFeedback = () => {
  const [items, setItems] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("customer_feedback" as any)
      .select("id, booking_id, client_name, rating, comment, service_name, source, is_complaint, public_display_consent, publication_status, is_featured, created_at")
      .order("created_at", { ascending: false });
    if (error) {
      toast.error("Could not load customer feedback", { description: error.message });
      setItems([]);
    } else {
      setItems((data ?? []) as Feedback[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const update = async (item: Feedback, values: Record<string, unknown>, success: string) => {
    setSavingId(item.id);
    const { data: auth } = await supabase.auth.getUser();
    const payload = {
      ...values,
      ...(values.publication_status === "approved"
        ? { approved_by: auth.user?.id ?? null, approved_at: new Date().toISOString() }
        : {}),
    };
    const { error } = await supabase.from("customer_feedback" as any).update(payload).eq("id", item.id);
    setSavingId(null);
    if (error) {
      toast.error("Feedback update failed", { description: error.message });
      return;
    }
    toast.success(success);
    await load();
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchesSearch = !q || [
        item.client_name, item.comment ?? "", item.service_name ?? "", item.booking_id ?? "",
      ].some((value) => value.toLowerCase().includes(q));
      const matchesFilter = filter === "all"
        || (filter === "complaints" && item.is_complaint)
        || (filter === "pending" && item.publication_status === "pending")
        || (filter === "approved" && item.publication_status === "approved")
        || (filter === "private" && ["private", "hidden", "not_requested"].includes(item.publication_status));
      return matchesSearch && matchesFilter;
    });
  }, [items, search, filter]);

  const pendingCount = items.filter((item) => item.publication_status === "pending" && !item.is_complaint && item.public_display_consent).length;
  const complaintCount = items.filter((item) => item.is_complaint).length;
  const approvedCount = items.filter((item) => item.publication_status === "approved").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Customer Feedback</h1>
          <p className="text-sm text-muted-foreground">Review customer ratings, handle complaints privately and moderate testimonials.</p>
        </div>
        <Button variant="outline" onClick={() => void load()} disabled={loading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card><CardContent className="p-4"><p className="text-2xl font-semibold">{pendingCount}</p><p className="text-xs text-muted-foreground">Awaiting moderation</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-2xl font-semibold">{complaintCount}</p><p className="text-xs text-muted-foreground">Private complaints / low ratings</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-2xl font-semibold">{approvedCount}</p><p className="text-xs text-muted-foreground">Approved testimonials</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Feedback register</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input className="pl-9" placeholder="Search client, comment or service…" value={search} onChange={(event) => setSearch(event.target.value)} />
            </div>
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger className="sm:w-56"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All feedback</SelectItem>
                <SelectItem value="pending">Awaiting moderation</SelectItem>
                <SelectItem value="approved">Approved testimonials</SelectItem>
                <SelectItem value="complaints">Complaints / low ratings</SelectItem>
                <SelectItem value="private">Private / hidden</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {loading ? <p className="py-10 text-center text-sm text-muted-foreground">Loading feedback…</p>
            : filtered.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">No feedback matches this view.</p>
            : <div className="space-y-3">
              {filtered.map((item) => {
                const eligible = item.source === "signature" && item.public_display_consent && !item.is_complaint && Boolean(item.comment?.trim());
                return (
                  <div key={item.id} className="rounded-xl border p-4 space-y-3">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold">{item.client_name}</p>
                          <Badge variant="outline">{item.source === "signature" ? "Customer signature" : "Staff entry"}</Badge>
                          {item.is_complaint && <Badge variant="destructive">Private complaint</Badge>}
                          <Badge variant={item.publication_status === "approved" ? "default" : "secondary"}>{item.publication_status.replace("_", " ")}</Badge>
                        </div>
                        <div className="mt-1 flex items-center gap-1 text-amber-500" aria-label={`${item.rating} out of 5 stars`}>
                          {Array.from({ length: 5 }, (_, index) => <Star key={index} className={`h-4 w-4 ${index < item.rating ? "fill-current" : "text-muted"}`} />)}
                          <span className="ml-1 text-xs text-muted-foreground">{item.rating}/5</span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">{item.service_name || "Service not recorded"} · {new Date(item.created_at).toLocaleString()}</p>
                      </div>
                      {item.public_display_consent
                        ? <Badge variant="outline">Public display consent given</Badge>
                        : <Badge variant="outline">Private feedback only</Badge>}
                    </div>
                    {item.comment
                      ? <p className="whitespace-pre-wrap rounded-lg bg-muted/50 p-3 text-sm">{item.comment}</p>
                      : <p className="text-sm italic text-muted-foreground">No written comment supplied.</p>}
                    {item.booking_id && <p className="text-xs text-muted-foreground">Booking reference: {item.booking_id}</p>}
                    <div className="flex flex-wrap gap-2">
                      {eligible && item.publication_status !== "approved" && (
                        <Button size="sm" disabled={savingId === item.id} onClick={() => void update(item, { publication_status: "approved" }, "Testimonial approved for public display.")}>
                          <Check className="mr-1 h-4 w-4" /> Approve testimonial
                        </Button>
                      )}
                      {item.publication_status !== "hidden" && item.publication_status !== "private" && (
                        <Button size="sm" variant="outline" disabled={savingId === item.id} onClick={() => void update(item, { publication_status: "hidden", is_featured: false }, "Feedback hidden from public display.")}>
                          <EyeOff className="mr-1 h-4 w-4" /> Hide from website
                        </Button>
                      )}
                      {item.publication_status === "approved" && (
                        <Button size="sm" variant="outline" disabled={savingId === item.id} onClick={() => void update(item, { is_featured: !item.is_featured }, item.is_featured ? "Testimonial unfeatured." : "Testimonial featured.")}>
                          {item.is_featured ? "Remove featured status" : "Feature testimonial"}
                        </Button>
                      )}
                      {item.is_complaint && <p className="self-center text-xs text-muted-foreground">Complaints and ratings of 1–2 are never eligible for public display.</p>}
                      {!eligible && !item.is_complaint && <p className="self-center text-xs text-muted-foreground">Public display requires signature feedback, written comment and explicit consent.</p>}
                    </div>
                  </div>
                );
              })}
            </div>}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminFeedback;
