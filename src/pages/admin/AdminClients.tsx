import { Users } from "lucide-react";

const clients = [
  { id: "1", name: "Jane Wanjiku", phone: "+254 712 345 678", location: "Westlands", bookings: 3 },
  { id: "2", name: "Peter Omondi", phone: "+254 722 987 654", location: "Kilimani", bookings: 2 },
  { id: "3", name: "Mary Akinyi", phone: "+254 733 456 789", location: "Lavington", bookings: 1 },
  { id: "4", name: "John Kamau", phone: "+254 711 222 333", location: "Karen", bookings: 4 },
];

const AdminClients = () => (
  <div className="space-y-4">
    <h2 className="text-lg font-bold">Clients</h2>

    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="text-left p-3 font-medium text-muted-foreground">Name</th>
              <th className="text-left p-3 font-medium text-muted-foreground">Phone</th>
              <th className="text-left p-3 font-medium text-muted-foreground hidden sm:table-cell">Location</th>
              <th className="text-left p-3 font-medium text-muted-foreground">Bookings</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {clients.map((c) => (
              <tr key={c.id}>
                <td className="p-3 font-medium">{c.name}</td>
                <td className="p-3 text-muted-foreground">{c.phone}</td>
                <td className="p-3 hidden sm:table-cell text-muted-foreground">{c.location}</td>
                <td className="p-3">
                  <span className="bg-accent text-accent-foreground text-xs font-medium px-2.5 py-1 rounded-full">
                    {c.bookings}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  </div>
);

export default AdminClients;
