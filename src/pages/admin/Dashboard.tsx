import { CalendarDays, Users, Clock } from "lucide-react";

const stats = [
  { label: "Total Bookings", value: "24", icon: CalendarDays },
  { label: "Total Clients", value: "18", icon: Users },
  { label: "Pending", value: "5", icon: Clock },
];

const recentBookings = [
  { id: "CCS-001234", client: "Jane Wanjiku", service: "Deep Cleaning", date: "2026-04-03", status: "Pending" },
  { id: "CCS-001233", client: "Peter Omondi", service: "Car Detailing", date: "2026-04-02", status: "Approved" },
  { id: "CCS-001232", client: "Mary Akinyi", service: "Fumigation", date: "2026-04-01", status: "Completed" },
  { id: "CCS-001231", client: "John Kamau", service: "Carpet & Sofa Cleaning", date: "2026-03-31", status: "Completed" },
];

const statusColor: Record<string, string> = {
  Pending: "bg-amber-100 text-amber-700",
  Approved: "bg-blue-100 text-blue-700",
  Completed: "bg-emerald-100 text-emerald-700",
  Cancelled: "bg-red-100 text-red-700",
};

const Dashboard = () => (
  <div className="space-y-6">
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {stats.map((s) => (
        <div key={s.label} className="bg-card border border-border rounded-xl p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-lg bg-accent flex items-center justify-center">
            <s.icon className="w-5 h-5 text-accent-foreground" />
          </div>
          <div>
            <p className="text-2xl font-bold">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </div>
        </div>
      ))}
    </div>

    <div className="bg-card border border-border rounded-xl">
      <div className="p-4 border-b border-border">
        <h2 className="font-semibold">Recent Bookings</h2>
      </div>
      <div className="divide-y divide-border">
        {recentBookings.map((b) => (
          <div key={b.id} className="p-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="font-medium text-sm truncate">{b.client}</p>
              <p className="text-xs text-muted-foreground">{b.service} · {b.date}</p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${statusColor[b.status]}`}>
                {b.status}
              </span>
              <span className="text-xs text-muted-foreground font-mono">{b.id}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

export default Dashboard;
