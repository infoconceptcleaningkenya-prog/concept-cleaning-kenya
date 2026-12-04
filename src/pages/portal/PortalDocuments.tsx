import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { CheckCircle2, Download, FileText, XCircle } from "lucide-react";
import jsPDF from "jspdf";

const formatMoney = (value: unknown) =>
  `KES ${Number(value || 0).toLocaleString("en-KE", { maximumFractionDigits: 0 })}`;

const formatDate = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" }) : "";

const downloadQuotationPdf = (quote: any) => {
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const margin = 18;
  const right = pageWidth - margin;
  const total = Number(quote.price || 0);
  const items = Array.isArray(quote.line_items) && quote.line_items.length
    ? quote.line_items
    : [{ name: quote.service_name || "Cleaning service", quantity: 1, unitPrice: total, total }];

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(18);
  pdf.setTextColor(20, 34, 52);
  pdf.text("CONCEPT CLEANING SERVICES", margin, 20);
  pdf.setFontSize(10);
  pdf.setFont("helvetica", "normal");
  pdf.setTextColor(95, 105, 115);
  pdf.text("OFFICIAL QUOTATION", margin, 27);
  pdf.setDrawColor(215, 220, 225);
  pdf.line(margin, 32, right, 32);

  pdf.setFontSize(10);
  pdf.setTextColor(45, 52, 60);
  pdf.text(`Quotation: ${quote.quotation_number || "—"}`, margin, 42);
  pdf.text(`Issued: ${formatDate(quote.created_at) || "—"}`, right, 42, { align: "right" });
  pdf.text(`Client: ${quote.client_name || "Valued client"}`, margin, 50);
  pdf.text(`Phone: ${quote.client_phone || "—"}`, right, 50, { align: "right" });
  pdf.text(`Service: ${quote.service_name || "Cleaning service"}`, margin, 58);
  if (quote.service_date) pdf.text(`Preferred service date: ${formatDate(quote.service_date)}`, margin, 66);

  let y = quote.service_date ? 80 : 72;
  pdf.setFillColor(244, 246, 248);
  pdf.rect(margin, y - 5, right - margin, 9, "F");
  pdf.setFont("helvetica", "bold");
  pdf.setTextColor(55, 65, 75);
  pdf.text("Description", margin + 2, y + 1);
  pdf.text("Qty", right - 48, y + 1, { align: "right" });
  pdf.text("Amount (KES)", right - 2, y + 1, { align: "right" });
  y += 11;

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  items.forEach((item: any) => {
    const quantity = Number(item.quantity) || 1;
    const unitPrice = Number(item.unitPrice ?? item.unit_price ?? item.price ?? 0);
    const lineTotal = Number(item.total ?? unitPrice * quantity);
    const lines = pdf.splitTextToSize(String(item.name || item.service_name || "Service"), right - margin - 72);
    const rowHeight = Math.max(7, lines.length * 4.5);
    if (y + rowHeight > 250) {
      pdf.addPage();
      y = 22;
    }
    pdf.setTextColor(45, 52, 60);
    pdf.text(lines, margin + 2, y);
    pdf.text(String(quantity), right - 48, y, { align: "right" });
    pdf.text(lineTotal.toLocaleString("en-KE", { maximumFractionDigits: 0 }), right - 2, y, { align: "right" });
    y += rowHeight;
    pdf.setDrawColor(232, 235, 238);
    pdf.line(margin, y - 2, right, y - 2);
  });

  y += 5;
  if (quote.subtotal != null) {
    pdf.setFontSize(9);
    pdf.text("Subtotal", right - 58, y, { align: "right" });
    pdf.text(Number(quote.subtotal).toLocaleString("en-KE", { maximumFractionDigits: 0 }), right - 2, y, { align: "right" });
    y += 6;
  }
  const discount = Number(quote.discount_amount || 0);
  if (discount > 0) {
    pdf.text("Discount", right - 58, y, { align: "right" });
    pdf.text(`-${discount.toLocaleString("en-KE", { maximumFractionDigits: 0 })}`, right - 2, y, { align: "right" });
    y += 6;
  }
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(12);
  pdf.setTextColor(20, 34, 52);
  pdf.text("TOTAL", right - 58, y + 2, { align: "right" });
  pdf.text(total.toLocaleString("en-KE", { maximumFractionDigits: 0 }), right - 2, y + 2, { align: "right" });

  y += 17;
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.setTextColor(100, 108, 116);
  const note = "The preferred service date is subject to confirmation. Our team will confirm availability after reviewing your response.";
  pdf.text(pdf.splitTextToSize(note, right - margin), margin, y);
  pdf.text("www.conceptcleaningservices.co.ke", margin, 282);
  pdf.text("Thank you for choosing Concept Cleaning Services.", right, 282, { align: "right" });

  const safeNumber = String(quote.quotation_number || "quotation").replace(/[^a-z0-9-_]/gi, "-");
  pdf.save(`${safeNumber}.pdf`);
};

const responseStatusStyle: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  awaiting_response: "bg-blue-50 text-blue-700",
  accepted: "bg-emerald/10 text-emerald",
  declined: "bg-destructive/10 text-destructive",
};

const PortalDocuments = () => {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState<any[]>([]);
  const [quotes, setQuotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [respondingId, setRespondingId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      setLoading(true);
      const { data: clients, error: clientError } = await supabase
        .from("clients")
        .select("id")
        .eq("user_id", user.id);

      if (clientError) throw clientError;
      const ids = (clients ?? []).map((client) => client.id);
      if (!ids.length) {
        if (active) {
          setInvoices([]);
          setQuotes([]);
          setLoading(false);
        }
        return;
      }

      const [invoiceResult, quotationResult] = await Promise.all([
        supabase.from("invoices").select("*").in("client_id", ids).order("created_at", { ascending: false }),
        supabase.from("quotations").select("*").in("client_id", ids).order("created_at", { ascending: false }),
      ]);

      if (invoiceResult.error) throw invoiceResult.error;
      if (quotationResult.error) throw quotationResult.error;
      if (!active) return;
      setInvoices(invoiceResult.data ?? []);
      setQuotes(quotationResult.data ?? []);
      setLoading(false);
    })().catch((error) => {
      console.error("Could not load customer documents:", error);
      if (active) {
        setLoading(false);
        toast({ title: "Unable to load documents", description: error?.message || "Please try again.", variant: "destructive" });
      }
    });
    return () => { active = false; };
  }, [user]);

  const respondToQuotation = async (quote: any, decision: "accepted" | "declined") => {
    const prompt = decision === "accepted"
      ? `Accept quotation ${quote.quotation_number}? This records your acceptance. Our team will still confirm service availability and the booking date.`
      : `Decline quotation ${quote.quotation_number}?`;
    if (!window.confirm(prompt)) return;

    setRespondingId(quote.id);
    const { data, error } = await (supabase as any).rpc("respond_to_customer_quotation", {
      p_quotation_id: quote.id,
      p_decision: decision,
      p_note: null,
    });

    if (error) {
      toast({ title: "Could not record your response", description: error.message, variant: "destructive" });
      setRespondingId(null);
      return;
    }

    const response = data as any;
    setQuotes((current) => current.map((item) => item.id === quote.id ? { ...item, ...response } : item));
    toast({
      title: decision === "accepted" ? "Quotation accepted" : "Quotation declined",
      description: decision === "accepted"
        ? "Your acceptance is recorded. Our team will contact you to confirm the booking."
        : "Your response is recorded. Contact us if you would like to discuss another option.",
    });
    setRespondingId(null);
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-primary">My Documents</h1>

      <Section title="Invoices" items={invoices} numField="invoice_number" empty="No invoices yet." />

      <section>
        <h2 className="text-sm uppercase tracking-widest text-muted-foreground mb-2">Quotations</h2>
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          {loading && <p className="p-6 text-sm text-muted-foreground text-center">Loading…</p>}
          {!loading && quotes.length === 0 && <p className="p-6 text-sm text-muted-foreground text-center">No quotations yet.</p>}
          <div className="divide-y divide-border">
            {quotes.map((quote) => {
              const status = quote.customer_response_status || "draft";
              const lineItems = Array.isArray(quote.line_items) ? quote.line_items : [];
              const canRespond = status === "awaiting_response";
              return (
                <article key={quote.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-sm">{quote.quotation_number}</p>
                      <p className="text-sm text-foreground">{quote.service_name}</p>
                      <p className="text-xs text-muted-foreground">
                        Issued {formatDate(quote.created_at)}
                        {quote.service_date ? ` · Preferred service date ${formatDate(quote.service_date)}` : ""}
                      </p>
                    </div>
                    <div className="text-right space-y-1">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ${responseStatusStyle[status] || "bg-muted"}`}>
                        {status.replaceAll("_", " ")}
                      </span>
                      <p className="font-bold text-primary">{formatMoney(quote.price)}</p>
                    </div>
                  </div>

                  {lineItems.length > 0 && (
                    <div className="rounded-xl bg-muted/40 p-3 space-y-2">
                      {lineItems.map((item: any, index: number) => {
                        const quantity = Number(item.quantity) || 1;
                        const unitPrice = Number(item.unitPrice ?? item.unit_price ?? item.price ?? 0);
                        const total = Number(item.total ?? unitPrice * quantity);
                        return (
                          <div key={item.id || index} className="flex justify-between gap-3 text-xs">
                            <span className="min-w-0">{item.name || item.service_name} × {quantity}</span>
                            <span className="shrink-0 font-medium">{formatMoney(total)}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {status === "accepted" && (
                    <p className="text-sm text-emerald">You accepted this quotation on {formatDate(quote.customer_responded_at)}. Our team will confirm availability and the booking.</p>
                  )}
                  {status === "declined" && (
                    <p className="text-sm text-muted-foreground">You declined this quotation on {formatDate(quote.customer_responded_at)}.</p>
                  )}
                  {quote.customer_response_note && (
                    <p className="text-xs text-muted-foreground">Your note: {quote.customer_response_note}</p>
                  )}

                  {canRespond && (
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" onClick={() => respondToQuotation(quote, "accepted")} disabled={respondingId === quote.id}>
                        <CheckCircle2 className="h-4 w-4 mr-1.5" />
                        {respondingId === quote.id ? "Saving…" : "Accept quotation"}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => respondToQuotation(quote, "declined")} disabled={respondingId === quote.id}>
                        <XCircle className="h-4 w-4 mr-1.5" />
                        Decline
                      </Button>
                    </div>
                  )}

                  <div>
                    <Button variant="outline" size="sm" onClick={() => downloadQuotationPdf(quote)}>
                      <Download className="h-4 w-4 mr-1.5" />Download Quotation
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {loading && invoices.length === 0 && quotes.length === 0 && <p className="text-sm text-muted-foreground">Loading documents…</p>}
    </div>
  );
};

const Section = ({ title, items, numField, empty }: any) => (
  <section>
    <h2 className="text-sm uppercase tracking-widest text-muted-foreground mb-2">{title}</h2>
    <div className="bg-card border border-border rounded-2xl overflow-hidden">
      {items.length === 0 ? (
        <p className="p-6 text-sm text-muted-foreground text-center">{empty}</p>
      ) : (
        <div className="divide-y divide-border">
          {items.map((document: any) => (
            <div key={document.id} className="p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">{document[numField]}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {document.service || document.service_name || "Invoice"} · {formatMoney(document.amount)}
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => window.print()}>
                <Download className="w-4 h-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  </section>
);

export default PortalDocuments;
