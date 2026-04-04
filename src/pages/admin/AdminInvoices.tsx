import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { toast } from "sonner";

interface Invoice {
  id: string;
  invoiceNumber: string;
  client: string;
  service: string;
  amount: number;
  date: string;
  status: string;
}

const sampleInvoices: Invoice[] = [
  { id: "1", invoiceNumber: "INV-0001", client: "Jane Wanjiku", service: "Deep Cleaning", amount: 12000, date: "2026-04-03", status: "Paid" },
  { id: "2", invoiceNumber: "INV-0002", client: "Peter Omondi", service: "Car Detailing", amount: 8000, date: "2026-04-02", status: "Pending" },
  { id: "3", invoiceNumber: "INV-0003", client: "Mary Akinyi", service: "Fumigation", amount: 5000, date: "2026-04-01", status: "Paid" },
];

const statusColor: Record<string, string> = {
  Paid: "bg-emerald-100 text-emerald-700",
  Pending: "bg-amber-100 text-amber-700",
  Overdue: "bg-red-100 text-red-700",
};

const AdminInvoices = () => {
  const [invoices] = useState(sampleInvoices);

  const handleExport = (inv: Invoice) => {
    toast.success(`Invoice ${inv.invoiceNumber} exported as PDF`);
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold">Invoices</h2>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left p-3 font-medium text-muted-foreground">Invoice #</th>
                <th className="text-left p-3 font-medium text-muted-foreground">Client</th>
                <th className="text-left p-3 font-medium text-muted-foreground hidden sm:table-cell">Service</th>
                <th className="text-left p-3 font-medium text-muted-foreground">Amount</th>
                <th className="text-left p-3 font-medium text-muted-foreground hidden md:table-cell">Date</th>
                <th className="text-left p-3 font-medium text-muted-foreground">Status</th>
                <th className="text-left p-3 font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="p-3 font-mono text-xs">{inv.invoiceNumber}</td>
                  <td className="p-3 font-medium">{inv.client}</td>
                  <td className="p-3 hidden sm:table-cell text-muted-foreground">{inv.service}</td>
                  <td className="p-3 font-semibold">KES {inv.amount.toLocaleString()}</td>
                  <td className="p-3 hidden md:table-cell text-muted-foreground">{inv.date}</td>
                  <td className="p-3">
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${statusColor[inv.status]}`}>
                      {inv.status}
                    </span>
                  </td>
                  <td className="p-3">
                    <Button variant="ghost" size="sm" className="text-xs" onClick={() => handleExport(inv)}>
                      <Download className="w-3.5 h-3.5 mr-1" /> PDF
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

export default AdminInvoices;
