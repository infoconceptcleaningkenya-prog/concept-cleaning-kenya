import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import {
  CalendarDays, Clock3, MapPin, RotateCw, ClipboardList, CheckCircle2,
  Hourglass, ArrowUpRight, Sparkles, CalendarPlus, Inbox,
} from "lucide-react";

type BookingRow = {
  id: string;
  kind: "request" | "booking";
  booking_number: string;
  service: string;
  date: string | null;
  time: string | null;
  location: string | null;
  status: string;
  price?: number | null;
  created_at: string;
};

type Filter = "All" | "In progress" | "Confirmed" | "Completed";

const statusStyle: Record<string, string> = {
  "Request received": "bg-amber-50 text-amber-800 ring-amber-200",
  "Under review": "bg-amber-50 text-amber-800 ring-amber-200",
  "Quotation sent": "bg-blue-50 text-blue-800 ring-blue-200",
  "Converted to booking": "bg-emerald-50 text-emerald-800 ring-emerald-200",
  Pending: "bg-amber-50 text-amber-800 ring-amber-200",
  Draft: "bg-muted text-muted-foreground ring-border",
  Approved: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  Completed: "bg-primary/10 text-primary ring-primary/15",
  Cancelled: "bg-rose-50 text-rose-800 ring-rose-200",
  Closed: "bg-muted text-muted-foreground ring-border",
};

const requestStatus = (status: string) => ({
  received: "Request received",
  under_review: "Under review",
  quoted: "Quotation sent",
  converted: "Converted to booking",
  closed: "Closed",
}[status] || "Request received");

const bookingStatus = (status: string) => ({
  pending: "Pending",
  draft: "Draft",
  confirmed: "Approved",
  completed: "Completed",
  cancelled: "Cancelled",
}[String(status || "").toLowerCase()] || String(status || "Pending"));

const serviceLabel = (booking: any) => {
  const lines = Array.isArray(booking.line_items) ? booking.line_items : [];
  const names = lines.map((line: any) => line.name || line.service_name).filter(Boolean);
  return names.join(", ") || booking.services?.name || "Cleaning service";
};

const formatDate = (value?: string | null) => {
  if (!value) return "Date to be arranged";
  const parsed = new Date(value.length === 10 ? value + "T00:00:00" : value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat("en-KE", { day: "numeric", month: "short", year: "numeric" }).format(parsed);
};

const filterFor = (row: BookingRow): Filter => {
  if (row.status === "Completed") return "Completed";
  if (["Approved", "Converted to booking"].includes(row.status)) return "Confirmed";
  if (["Cancelled", "Closed"].includes(row.status)) return "All";
  return "In progress";
};

const PortalBookings = () => {
  const { user } = useAuth();
  const [rows, setRows] = useState<BookingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("All");

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      setLoading(true);
      const [requestResult, clientResult] = await Promise.all([
        (supabase as any)
          .from("website_service_requests")
          .select("id,request_reference,status,service_location,preferred_date,preferred_time,created_at,website_service_request_items(service_name,quantity)")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(100),
        supabase.from("clients").select("id").eq("user_id", user.id),
      ]);

      const clientIds = (clientResult.data ?? []).map((client: any) => client.id);
      const bookingResult = clientIds.length
        ? await (supabase as any)
            .from("bookings")
            .select("id,booking_code,status,service_date,service_time,location,price,line_items,created_at,services(name)")
            .in("client_id", clientIds)
            .order("created_at", { ascending: false })
            .limit(100)
        : { data: [] as any[] };

      const requests: BookingRow[] = (requestResult.data ?? []).map((request: any) => ({
        id: "request-" + request.id,
        kind: "request",
        booking_number: request.request_reference || "Service request",
        service: (request.website_service_request_items ?? [])
          .map((item: any) => item.service_name + (item.quantity > 1 ? " × " + item.quantity : ""))
          .join(", ") || "Service request",
        date: request.preferred_date || request.created_at?.slice(0, 10) || null,
        time: request.preferred_time,
        location: request.service_location,
        status: requestStatus(request.status),
        created_at: request.created_at,
      }));

      const bookings: BookingRow[] = (bookingResult.data ?? []).map((booking: any) => ({
        id: "booking-" + booking.id,
        kind: "booking",
        booking_number: booking.booking_code || "Booking",
        service: serviceLabel(booking),
        date: booking.service_date,
        time: booking.service_time,
        location: booking.location,
        status: bookingStatus(booking.status),
        price: booking.price,
        created_at: booking.created_at,
      }));

      if (active) {
        setRows([...requests, ...bookings].sort((a, b) =>
          new Date(b.created_at || b.date || 0).getTime() - new Date(a.created_at || a.date || 0).getTime()
        ));
        setLoading(false);
      }
    })().catch((error) => {
      console.error("Could not load customer requests and bookings:", error);
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [user]);

  const counts = useMemo(() => ({
    all: rows.length,
    progress: rows.filter((row) => filterFor(row) === "In progress").length,
    confirmed: rows.filter((row) => filterFor(row) === "Confirmed").length,
    completed: rows.filter((row) => filterFor(row) === "Completed").length,
  }), [rows]);

  const visibleRows = useMemo(() => filter === "All"
    ? rows
    : rows.filter((row) => filterFor(row) === filter), [rows, filter]);

  const filters: { label: Filter; count: number }[] = [
    { label: "All", count: counts.all },
    { label: "In progress", count: counts.progress },
    { label: "Confirmed", count: counts.confirmed },
    { label: "Completed", count: counts.completed },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      <section className="relative overflow-hidden rounded-3xl border border-gold/20 bg-gradient-to-br from-cream via-background to-card p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-gold/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <p className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold">
              <Sparkles className="h-3.5 w-3.5" /> Your service history
            </p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-primary sm:text-4xl">My Bookings</h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">
              Keep track of your service requests, scheduled visits and completed work in one place.
            </p>
          </div>
          <Button asChild className="w-full sm:w-auto">
            <Link to="/booking"><CalendarPlus className="mr-2 h-4 w-4" /> Book a Service</Link>
          </Button>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total requests", value: counts.all, icon: ClipboardList, tone: "text-primary bg-primary/8" },
          { label: "In progress", value: counts.progress, icon: Hourglass, tone: "text-amber-700 bg-amber-50" },
          { label: "Confirmed", value: counts.confirmed, icon: CalendarDays, tone: "text-emerald-700 bg-emerald-50" },
          { label: "Completed", value: counts.completed, icon: CheckCircle2, tone: "text-primary bg-primary/8" },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-border bg-card p-4 shadow-soft sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground sm:text-sm">{item.label}</span>
              <span className={"flex h-9 w-9 items-center justify-center rounded-xl " + item.tone}>
                <item.icon className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 font-display text-2xl font-bold text-primary sm:text-3xl">{loading ? "—" : item.value}</p>
          </div>
        ))}
      </section>

      <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
        <div className="border-b border-border px-4 py-5 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold text-primary">Your activity</h2>
              <p className="mt-1 text-xs text-muted-foreground">Requests and bookings are shown newest first.</p>
            </div>
            <div className="flex gap-1 overflow-x-auto rounded-xl bg-muted/70 p-1">
              {filters.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setFilter(item.label)}
                  className={"shrink-0 rounded-lg px-3 py-2 text-xs font-medium transition " +
                    (filter === item.label ? "bg-card text-primary shadow-sm" : "text-muted-foreground hover:text-foreground")}
                >
                  {item.label}<span className="ml-1.5 opacity-65">{item.count}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 p-4 sm:p-6">
            {[1, 2, 3].map((n) => <div key={n} className="h-32 animate-pulse rounded-2xl bg-muted/60" />)}
          </div>
        ) : visibleRows.length === 0 ? (
          <div className="px-6 py-14 text-center sm:py-16">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <Inbox className="h-6 w-6" />
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold text-primary">
              {rows.length === 0 ? "Your next clean starts here" : "Nothing in this category yet"}
            </h3>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
              {rows.length === 0
                ? "When you request a service or make a booking, its progress and details will appear here."
                : "Try another filter to see your other service activity."}
            </p>
            {rows.length === 0 && (
              <Button asChild className="mt-5"><Link to="/booking">Explore Services <ArrowUpRight className="ml-2 h-4 w-4" /></Link></Button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-border">
            {visibleRows.map((booking) => (
              <article key={booking.id} className="p-4 transition-colors hover:bg-muted/20 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/5 text-primary">
                    {booking.kind === "request" ? <ClipboardList className="h-5 w-5" /> : <CalendarDays className="h-5 w-5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-semibold leading-snug text-primary sm:text-lg">{booking.service}</h3>
                      <span className={"inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-semibold ring-1 ring-inset " + (statusStyle[booking.status] || "bg-muted text-muted-foreground ring-border")}>
                        {booking.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">Reference: {booking.booking_number}</p>
                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />{formatDate(booking.date)}</span>
                      {booking.time && <span className="inline-flex items-center gap-1.5"><Clock3 className="h-3.5 w-3.5" />{booking.time}</span>}
                      {booking.location && <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{booking.location}</span>}
                    </div>
                    {booking.kind === "request" && (
                      <p className="mt-3 rounded-xl bg-muted/60 px-3 py-2 text-xs leading-5 text-muted-foreground">
                        Your service request is being processed. We’ll share the official quotation once it has been reviewed.
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 sm:pt-1">
                    <Button variant="outline" size="sm" className="w-full sm:w-auto" asChild>
                      <Link to={"/booking?service=" + encodeURIComponent(booking.service.split(",")[0])}>
                        <RotateCw className="mr-1.5 h-3.5 w-3.5" /> Book Again
                      </Link>
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      <p className="px-1 text-center text-[11px] text-muted-foreground">
        Need help with a booking? Contact our concierge team through WhatsApp.
      </p>
    </div>
  );
};

export default PortalBookings;
