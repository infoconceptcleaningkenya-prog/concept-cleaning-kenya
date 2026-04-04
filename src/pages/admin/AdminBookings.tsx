import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileText } from "lucide-react";

interface Booking {
  id: string;
  client: string;
  phone: string;
  service: string;
  date: string;
  time: string;
  location: string;
  status: string;
}

const initialBookings: Booking[] = [
  { id: "CCS-001234", client: "Jane Wanjiku", phone: "+254 712 345 678", service: "Deep Cleaning", date: "2026-04-03", time: "10:00 AM", location: "Westlands", status: "Pending" },
  { id: "CCS-001233", client: "Peter Omondi", phone: "+254 722 987 654", service: "Car Detailing", date: "2026-04-02", time: "2:00 PM", location: "Kilimani", status: "Approved" },
  { id: "CCS-001232", client: "Mary Akinyi", phone: "+254 733 456 789", service: "Fumigation", date: "2026-04-01", time: "9:00 AM", location: "Lavington", status: "Completed" },
  { id: "CCS-001231", client: "John Kamau", phone: "+254 711 222 333", service: "Carpet & Sofa Cleaning", date: "2026-03-31", time: "11:00 AM", location: "Karen", status: "Completed" },
];

const statusColor: Record<string, string> = {
  Pending: "bg-amber-100 text-amber-700",
  Approved: "bg-blue-100 text-blue-700",
  Completed: "bg-emerald-100 text-emerald-700",
  Cancelled: "bg-red-100 text-red-700",
};

const AdminBookings = () => {
  const [bookings, setBookings] = useState(initialBookings);

  const updateStatus = (id: string, status: string) => {
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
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
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="p-3 font-mono text-xs">{b.id}</td>
                  <td className="p-3">
                    <p className="font-medium">{b.client}</p>
                    <p className="text-xs text-muted-foreground">{b.phone}</p>
                  </td>
                  <td className="p-3 hidden sm:table-cell">{b.service}</td>
                  <td className="p-3 hidden md:table-cell text-muted-foreground">{b.date} · {b.time}</td>
                  <td className="p-3">
                    <Select value={b.status} onValueChange={(v) => updateStatus(b.id, v)}>
                      <SelectTrigger className="w-32 h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {["Pending", "Approved", "Completed", "Cancelled"].map((s) => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="p-3">
                    <Button variant="ghost" size="sm" className="text-xs">
                      <FileText className="w-3.5 h-3.5 mr-1" /> Invoice
                    </Button>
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
