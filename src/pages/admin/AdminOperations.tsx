import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, ClipboardList, RefreshCw, Search, Users, UserRoundCheck } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

type Booking = Tables<"bookings"> & {
  clients: { name: string; phone: string | null; location: string | null } | null;
};
type StaffMember = Pick<Tables<"staff">, "id" | "name" | "role" | "status">;
type Assignment = Tables<"job_assignments"> & {
  staff: Pick<Tables<"staff">, "id" | "name" | "role"> | null;
};

const BOOKING_STATUSES = ["Pending", "Approved", "Completed", "Cancelled"];
const statusStyles: Record<string, string> = {
  Pending: "bg-amber-100 text-amber-800",
  Approved: "bg-blue-100 text-blue-800",
  Completed: "bg-emerald-100 text-emerald-800",
  Cancelled: "bg-muted text-muted-foreground",
};

const AdminOperations = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [selectedStaffIds, setSelectedStaffIds] = useState<string[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    const [bookingResult, staffResult, assignmentResult] = await Promise.all([
      supabase.from("bookings").select("*, clients(name, phone, location)").order("date", { ascending: true }),
      supabase.from("staff").select("id, name, role, status").eq("status", "Active").order("name"),
      supabase.from("job_assignments").select("*, staff(id, name, role)").order("created_at", { ascending: false }),
    ]);
    const firstError = bookingResult.error || staffResult.error || assignmentResult.error;
    if (firstError) toast.error("Some operations data could not be loaded", { description: firstError.message });
    setBookings((bookingResult.data ?? []) as Booking[]);
    setStaff((staffResult.data ?? []) as StaffMember[]);
    setAssignments((assignmentResult.data ?? []) as Assignment[]);
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const assignmentMap = useMemo(() => {
    const map = new Map<string, Assignment[]>();
    assignments.forEach((assignment) => {
      if (!assignment.booking_id) return;
      const current = map.get(assignment.booking_id) ?? [];
      current.push(assignment);
      map.set(assignment.booking_id, current);
    });
    return map;
  }, [assignments]);

  const filteredBookings = useMemo(() => {
    const query = search.trim().toLowerCase();
    return bookings.filter((booking) => {
      const matchesQuery = !query || [
        booking.booking_number, booking.service, booking.clients?.name ?? "",
        booking.clients?.phone ?? "", booking.location ?? "",
      ].some((value) => value.toLowerCase().includes(query));
      return matchesQuery && (statusFilter === "all" || booking.status === statusFilter);
    });
  }, [bookings, search, statusFilter]);

  const openAssignments = (booking: Booking) => {
    setSelectedBooking(booking);
    const currentIds = (assignmentMap.get(booking.id) ?? [])
      .map((assignment) => assignment.staff_id)
      .filter((id): id is string => Boolean(id));
    const ids = currentIds.length ? currentIds : booking.assigned_staff_id ? [booking.assigned_staff_id] : [];
    setSelectedStaffIds([...new Set(ids)]);
  };

  const toggleStaff = (staffId: string, checked: boolean) => {
    setSelectedStaffIds((current) => checked
      ? [...new Set([...current, staffId])]
      : current.filter((id) => id !== staffId));
  };

  const saveAssignments = async () => {
    if (!selectedBooking) return;
    setSaving(true);
    const current = assignmentMap.get(selectedBooking.id) ?? [];
    const existingIds = new Set(current.map((item) => item.staff_id).filter(Boolean));
    const selectedIds = new Set(selectedStaffIds);
    const removeIds = current.filter((item) => !item.staff_id || !selectedIds.has(item.staff_id)).map((item) => item.id);
    const addIds = selectedStaffIds.filter((id) => !existingIds.has(id));
    let error: { message: string } | null = null;
    if (removeIds.length) {
      const result = await supabase.from("job_assignments").delete().in("id", removeIds);
      error = result.error;
    }
    if (!error && addIds.length) {
      const result = await supabase.from("job_assignments").insert(addIds.map((staff_id) => ({ booking_id: selectedBooking.id, staff_id })));
      error = result.error;
    }
    if (!error) {
      const result = await supabase.from("bookings").update({ assigned_staff_id: selectedStaffIds[0] ?? null }).eq("id", selectedBooking.id);
      error = result.error;
    }
    setSaving(false);
    if (error) {
      toast.error("Unable to save the team assignment", { description: error.message });
      await load();
      return;
    }
    toast.success(selectedStaffIds.length
      ? selectedStaffIds.length + " team member(s) assigned to " + selectedBooking.booking_number + "."
      : "Team assignment cleared for " + selectedBooking.booking_number + ".");
    setSelectedBooking(null);
    await load();
  };

  const updateStatus = async (booking: Booking, status: string) => {
    const { error } = await supabase.from("bookings").update({ status }).eq("id", booking.id);
    if (error) {
      toast.error("Unable to update booking status", { description: error.message });
      return;
    }
    setBookings((current) => current.map((item) => item.id === booking.id ? { ...item, status } : item));
    toast.success("Booking " + booking.booking_number + " updated.");
  };

  const activeAssignments = assignments.filter((assignment) => assignment.booking_id && assignment.staff_id);
  const assignedBookingIds = new Set(activeAssignments.map((assignment) => assignment.booking_id));
  const unassignedCount = bookings.filter((booking) => !booking.assigned_staff_id && !assignedBookingIds.has(booking.id)).length;
  const today = new Date().toISOString().slice(0, 10);
  const todayCount = bookings.filter((booking) => booking.date === today && booking.status !== "Cancelled").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Job Operations</h1>
          <p className="text-sm text-muted-foreground">Coordinate bookings, field teams and job status from one workspace.</p>
        </div>
        <Button variant="outline" onClick={() => void load()} disabled={loading}>
          <RefreshCw className={"mr-2 h-4 w-4 " + (loading ? "animate-spin" : "")} /> Refresh
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card><CardContent className="flex items-center gap-3 p-4"><div className="rounded-lg bg-muted p-2"><ClipboardList className="h-5 w-5" /></div><div><p className="text-2xl font-semibold">{bookings.length}</p><p className="text-xs text-muted-foreground">Total bookings</p></div></CardContent></Card>
        <Card><CardContent className="flex items-center gap-3 p-4"><div className="rounded-lg bg-muted p-2"><CalendarDays className="h-5 w-5" /></div><div><p className="text-2xl font-semibold">{todayCount}</p><p className="text-xs text-muted-foreground">Scheduled today</p></div></CardContent></Card>
        <Card><CardContent className="flex items-center gap-3 p-4"><div className="rounded-lg bg-muted p-2"><Users className="h-5 w-5" /></div><div><p className="text-2xl font-semibold">{unassignedCount}</p><p className="text-xs text-muted-foreground">Awaiting team assignment</p></div></CardContent></Card>
      </div>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">Booking schedule & field teams</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" placeholder="Search booking, client, phone or location…" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="sm:w-48"><SelectValue placeholder="Filter status" /></SelectTrigger>
              <SelectContent><SelectItem value="all">All statuses</SelectItem>{BOOKING_STATUSES.map((status) => <SelectItem key={status} value={status}>{status}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          {loading ? <p className="py-10 text-center text-sm text-muted-foreground">Loading operations…</p>
            : filteredBookings.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">No bookings match this view.</p>
            : <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-sm">
                <thead><tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="px-3 py-3 font-medium">Booking / Client</th><th className="px-3 py-3 font-medium">Service / Location</th><th className="px-3 py-3 font-medium">Schedule</th><th className="px-3 py-3 font-medium">Assigned team</th><th className="px-3 py-3 font-medium">Status</th><th className="px-3 py-3 font-medium">Actions</th>
                </tr></thead>
                <tbody className="divide-y">
                  {filteredBookings.map((booking) => {
                    const team = assignmentMap.get(booking.id) ?? [];
                    const assignedNames = team.map((item) => item.staff?.name).filter(Boolean);
                    const fallbackName = staff.find((item) => item.id === booking.assigned_staff_id)?.name;
                    const names = assignedNames.length ? [...new Set(assignedNames)] : fallbackName ? [fallbackName] : [];
                    return <tr key={booking.id} className="align-top">
                      <td className="px-3 py-3"><p className="font-medium">{booking.booking_number}</p><p>{booking.clients?.name ?? "Guest / unknown client"}</p><p className="text-xs text-muted-foreground">{booking.clients?.phone ?? ""}</p></td>
                      <td className="px-3 py-3"><p>{booking.service}</p><p className="text-xs text-muted-foreground">{booking.location ?? booking.clients?.location ?? "Location not set"}</p></td>
                      <td className="px-3 py-3 whitespace-nowrap"><p>{booking.date}</p><p className="text-xs text-muted-foreground">{booking.time || "Time not set"}</p></td>
                      <td className="px-3 py-3">{names.length ? <div className="flex max-w-56 flex-wrap gap-1">{names.map((name) => <Badge key={name} variant="secondary">{name}</Badge>)}</div> : <span className="text-xs text-muted-foreground">Not assigned</span>}</td>
                      <td className="px-3 py-3">
                        <Select value={booking.status} onValueChange={(value) => void updateStatus(booking, value)}>
                          <SelectTrigger className="h-8 w-32 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>{BOOKING_STATUSES.map((status) => <SelectItem key={status} value={status}>{status}</SelectItem>)}</SelectContent>
                        </Select>
                        <Badge className={"mt-1 " + (statusStyles[booking.status] ?? "")} variant="outline">{booking.status}</Badge>
                      </td>
                      <td className="px-3 py-3"><Button size="sm" variant="outline" onClick={() => openAssignments(booking)}><UserRoundCheck className="mr-2 h-4 w-4" /> Manage team</Button></td>
                    </tr>;
                  })}
                </tbody>
              </table>
            </div>}
        </CardContent>
      </Card>

      <Dialog open={Boolean(selectedBooking)} onOpenChange={(open) => { if (!open && !saving) setSelectedBooking(null); }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader><DialogTitle>Assign field team</DialogTitle>
            {selectedBooking && <p className="text-sm text-muted-foreground">{selectedBooking.booking_number} · {selectedBooking.service}</p>}
          </DialogHeader>
          {staff.length === 0 ? <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">No active staff members are available. Add or activate team members in the Staff area first.</p>
            : <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Select one or more team members. The first selected person is saved as the primary assignee.</p>
              {staff.map((member) => <label key={member.id} className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 hover:bg-muted/50">
                <input type="checkbox" className="h-4 w-4 accent-primary" checked={selectedStaffIds.includes(member.id)} onChange={(event) => toggleStaff(member.id, event.target.checked)} />
                <span className="min-w-0 flex-1"><span className="block text-sm font-medium">{member.name}</span><span className="block text-xs text-muted-foreground">{member.role}</span></span>
                {selectedStaffIds[0] === member.id && <Badge>Primary</Badge>}
              </label>)}
            </div>}
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setSelectedBooking(null)} disabled={saving}>Cancel</Button><Button onClick={() => void saveAssignments()} disabled={saving || staff.length === 0}>{saving ? "Saving…" : "Save team"}</Button></div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminOperations;
