import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Calendar, RotateCw } from "lucide-react";

const statusStyle: Record<string, string> = {
  "Request received": "bg-gold/10 text-gold-foreground",
  "Under review": "bg-gold/10 text-gold-foreground",
  "Quotation sent": "bg-primary/10 text-primary",
  "Converted to booking": "bg-emerald/10 text-emerald",
  Pending: "bg-gold/10 text-gold-foreground",
  Draft: "bg-muted text-muted-foreground",
  Approved: "bg-emerald/10 text-emerald",
  Completed: "bg-primary/10 text-primary",
  Cancelled: "bg-destructive/10 text-destructive",
  Closed: "bg-muted text-muted-foreground",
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

const PortalBookings = () => {
  const { user } = useAuth();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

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

      const requests = (requestResult.data ?? []).map((request: any) => ({
        id: "request-" + request.id,
        kind: "request",
        booking_number: request.request_reference,
        service: (request.website_service_request_items ?? [])
          .map((item: any) => item.service_name + (item.quantity > 1 ? " × " + item.quantity : ""))
          .join(", ") || "Service request",
        date: request.preferred_date || request.created_at?.slice(0, 10) || "To be arranged",
        time: request.preferred_time,
        location: request.service_location,
        status: requestStatus(request.status),
        created_at: request.created_at,
      }));

      const bookings = (bookingResult.data ?? []).map((booking: any) => ({
        id: "booking-" + booking.id,
        kind: "booking",
        booking_number: booking.booking_code,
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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-primary">My Bookings & Requests</h1>
        <Button asChild><Link to="/booking"><Calendar className="w-4 h-4 mr-2" />New Booking</Link></Button>
      </div>
      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        {loading && <p className="p-6 text-sm text-muted-foreground text-center">Loading…</p>}
        {!loading && rows.length === 0 && <p className="p-8 text-sm text-muted-foreground text-center">No bookings or requests yet.</p>}
        <div className="divide-y divide-border">
          {rows.map((booking) => (
            <div key={booking.id} className="p-4 flex items-center gap-3 flex-wrap">
              <div className="flex-1 min-w-0">
                <p className="font-medium">{booking.service}</p>
                <p className="text-xs text-muted-foreground">
                  {booking.booking_number} · {booking.date || "Date to be arranged"}
                  {booking.time ? " · " + booking.time : ""}
                  {booking.location ? " · " + booking.location : ""}
                </p>
                {booking.kind === "request" && <p className="text-[11px] text-muted-foreground mt-1">Service request — awaiting review and official quotation.</p>}
              </div>
              <span className={"text-xs font-medium px-2.5 py-1 rounded-full " + (statusStyle[booking.status] ?? "bg-muted")}>{booking.status}</span>
              <Button variant="outline" size="sm" asChild>
                <Link to={"/booking?service=" + encodeURIComponent(booking.service.split(",")[0])}><RotateCw className="w-3.5 h-3.5 mr-1.5" />Book Again</Link>
              </Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PortalBookings;
