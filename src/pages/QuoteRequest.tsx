import { useEffect, useMemo, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, Download, FileText, Loader2, MapPin, Phone, UserRound } from "lucide-react";
import jsPDF from "jspdf";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import PageHead from "@/components/PageHead";
import { fetchWebsiteCatalogue } from "@/lib/website-service-intake";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

const money = (value: unknown) => `KES ${Math.round(Number(value ?? 0)).toLocaleString("en-KE")}`;

const QuoteRequest = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [services, setServices] = useState<any[]>([]);
  const [bundles, setBundles] = useState<any[]>([]);
  const [catalogueLoading, setCatalogueLoading] = useState(true);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [quotationPdfUrl, setQuotationPdfUrl] = useState("");
  const [quotationFilename, setQuotationFilename] = useState("");
  const [savedQuotationNumber, setSavedQuotationNumber] = useState("");

  useEffect(() => {
    return () => {
      if (quotationPdfUrl) URL.revokeObjectURL(quotationPdfUrl);
    };
  }, [quotationPdfUrl]);

  const packageId = params.get("package");
  const serviceId = params.get("serviceId");
  const serviceName = params.get("service");
  const packageNotes = params.get("packageNotes") || "";

  useEffect(() => {
    let active = true;
    fetchWebsiteCatalogue()
      .then((catalogue) => {
        if (!active) return;
        setServices(catalogue.services ?? []);
        setBundles(catalogue.bundles ?? []);
      })
      .catch((err) => {
        console.error("Quotation catalogue could not be loaded:", err);
        if (active) setError(err?.message || "We couldn't load this selection. Please try again.");
      })
      .finally(() => { if (active) setCatalogueLoading(false); });
    return () => { active = false; };
  }, []);

  const selectedBundle = useMemo(
    () => bundles.find((item) => String(item.id) === String(packageId)) ?? null,
    [bundles, packageId],
  );
  const selectedService = useMemo(
    () => services.find((item) => String(item.id) === String(serviceId))
      ?? services.find((item) => String(item.name ?? "").trim().toLowerCase() === String(serviceName ?? "").trim().toLowerCase())
      ?? null,
    [services, serviceId, serviceName],
  );
  const title = selectedBundle?.title || selectedService?.name || serviceName || "Selected service";
  const validSelection = Boolean(selectedBundle || selectedService);

  const requestedQuantities = useMemo(() => new Map(params.getAll("serviceQty").map((entry) => { const split = entry.lastIndexOf(":"); return [entry.slice(0, split), Math.max(1, Number(entry.slice(split + 1)) || 1)] as const; }).filter(([id]) => Boolean(id))), [params]);

  const packageLines = useMemo(() => {
    if (!selectedBundle) return [];
    return (selectedBundle.items ?? []).map((item: any, index: number) => {
      const label = item.item_label || item.service_name || item.service?.name
        || services.find((service) => String(service.id) === String(item.service_id ?? item.serviceId))?.name
        || `Included service ${index + 1}`;
      const serviceId = String(item.service_id ?? item.serviceId ?? item.service?.id ?? services.find((service) => String(service.name ?? "").trim().toLowerCase() === String(label).trim().toLowerCase())?.id ?? "");
      const quantity = Math.max(1, Number(requestedQuantities.get(serviceId) ?? item.quantity ?? 1));
      const relationship = String(item.relationship ?? item.service_relationship ?? "").toLowerCase();
      const complimentary = relationship === "included" || Boolean(item.is_complimentary ?? item.complimentary ?? item.is_free ?? item.free)
        || /\b(complimentary|free)\b/i.test(String(label));
      const normalUnitValue = Math.max(0, Number(item.reference_unit_value ?? item.individual_price ?? 0));
      const charge = complimentary ? 0 : Math.max(0, Number(item.individual_price ?? 0));
      return { label, quantity, complimentary, normalValue: normalUnitValue * quantity, charge: charge * quantity, description: item.description || item.size_label || "" };
    });
  }, [selectedBundle, services, requestedQuantities]);

  const packagePrice = Number(selectedBundle?.price_value ?? 0);
  const normalValue = packageLines.reduce((sum, line) => sum + line.normalValue, 0);
  const savings = Math.max(0, normalValue - packagePrice);
  const servicePrice = Number(selectedService?.price_value ?? 0);
  const customService = selectedService?.price_type === "custom";

  const downloadQuotation = async () => {
    if (!name.trim() || !phone.trim() || !location.trim()) {
      toast.error("Please enter your name, phone number and location.");
      return;
    }
    if (!/^[0-9+()\s-]{7,20}$/.test(phone.trim())) {
      toast.error("Please enter a valid phone number.");
      return;
    }
    setSubmitting(true);
    try {
      const quotationLineItems = selectedBundle
        ? [
            ...packageLines.map((line) => ({
              name: line.label,
              description: [line.description, line.complimentary ? "Complimentary service — KES 0" : "Included in package price"].filter(Boolean).join(" · "),
              quantity: line.quantity,
              unitPrice: 0,
              total: 0,
            })),
            { name: `${title} package price`, description: "Total package charge", quantity: 1, unitPrice: packagePrice, total: packagePrice },
          ]
        : [{ name: title, description: customService ? "Price subject to assessment and confirmation" : "Indicative service price", quantity: 1, unitPrice: servicePrice, total: servicePrice }];
      const quotationSubtotal = selectedBundle ? Math.max(normalValue, packagePrice) : servicePrice;
      const quotationDiscount = selectedBundle ? savings : 0;
      const { data: savedQuotation, error: quotationError } = await supabase.rpc("create_website_quotation", {
        p_client_name: name.trim(),
        p_client_phone: phone.trim(),
        p_client_location: location.trim(),
        p_service_name: String(title),
        p_price: selectedBundle ? packagePrice : servicePrice,
        p_subtotal: quotationSubtotal,
        p_discount_amount: quotationDiscount,
        p_line_items: quotationLineItems,
      });
      if (quotationError) throw quotationError;
      const quotationNumber = (savedQuotation as any)?.quotation_number;
      if (!quotationNumber) throw new Error("The quotation service did not return a quotation number.");

      const pdf = new jsPDF({ unit: "mm", format: "a4" });
      const margin = 17;
      const pageWidth = pdf.internal.pageSize.getWidth();
      const right = pageWidth - margin;
      let y = 20;
      const ensureSpace = (height: number) => {
        if (y + height <= 275) return;
        pdf.addPage();
        y = 20;
      };
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(17);
      pdf.setTextColor(15, 38, 61);
      pdf.text("CONCEPT CLEANING SERVICES", margin, y);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8.5);
      pdf.setTextColor(130, 103, 57);
      pdf.text("PROFESSIONAL CLEANING · FUMIGATION · PROPERTY CARE", margin, y + 7);
      pdf.setFontSize(11);
      pdf.setFont("helvetica", "bold");
      pdf.text("INDICATIVE QUOTATION", right, y, { align: "right" });
      pdf.setFontSize(8);
      pdf.setFont("helvetica", "normal");
      pdf.text(`Quotation No: ${quotationNumber}`, right, y + 12, { align: "right" });
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8);
      pdf.setTextColor(100, 100, 100);
      pdf.text(`Prepared: ${new Date().toLocaleDateString("en-KE")}`, right, y + 7, { align: "right" });
      y += 17;
      pdf.setDrawColor(205, 180, 130);
      pdf.line(margin, y, right, y);
      y += 10;

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(10);
      pdf.setTextColor(25, 40, 55);
      pdf.text("CUSTOMER DETAILS", margin, y);
      y += 7;
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9);
      pdf.text(`Name: ${name.trim()}`, margin, y);
      y += 6;
      pdf.text(`Phone: ${phone.trim()}`, margin, y);
      y += 6;
      pdf.text(`Location: ${location.trim()}`, margin, y);
      y += 11;

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(11);
      pdf.text(selectedBundle ? "SELECTED PACKAGE & INCLUSIONS" : "SELECTED SERVICE", margin, y);
      y += 7;
      pdf.setFontSize(10);
      pdf.text(String(title), margin, y);
      y += 8;

      if (selectedBundle && packageLines.length) {
        pdf.setFillColor(243, 245, 247);
        pdf.rect(margin, y - 4, right - margin, 8, "F");
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(7.5);
        pdf.setTextColor(80, 88, 96);
        pdf.text("SERVICE / INCLUSION", margin + 2, y + 1);
        pdf.text("QTY", 116, y + 1, { align: "right" });
        pdf.text("NORMAL VALUE", 151, y + 1, { align: "right" });
        pdf.text("CUSTOMER CHARGE", right - 2, y + 1, { align: "right" });
        y += 10;
        packageLines.forEach((line, index) => {
          ensureSpace(13);
          pdf.setFont("helvetica", "bold");
          pdf.setFontSize(8.5);
          pdf.setTextColor(line.complimentary ? 15 : 30, line.complimentary ? 130 : 40, line.complimentary ? 85 : 50);
          pdf.text(`${index + 1}. ${line.label}${line.complimentary ? " · COMPLIMENTARY" : ""}`, margin + 2, y);
          pdf.setFont("helvetica", "normal");
          pdf.setTextColor(45, 50, 55);
          pdf.text(String(line.quantity), 116, y, { align: "right" });
          pdf.text(line.normalValue > 0 ? money(line.normalValue) : "Value pending", 151, y, { align: "right" });
          pdf.setFont("helvetica", "bold");
          pdf.setTextColor(line.complimentary ? 15 : 45, line.complimentary ? 130 : 50, line.complimentary ? 85 : 55);
          pdf.text(line.complimentary ? "FREE · KES 0" : "Included in package", right - 2, y, { align: "right" });
          y += 6;
          if (line.description) {
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(7.5);
            pdf.setTextColor(110, 110, 110);
            const details = pdf.splitTextToSize(String(line.description), 100);
            pdf.text(details, margin + 4, y);
            y += details.length * 3.5;
          }
          pdf.setDrawColor(230, 232, 234);
          pdf.line(margin, y, right, y);
          y += 4;
        });
        ensureSpace(45);
        y += 3;
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(9);
        pdf.setTextColor(70, 75, 80);
        pdf.text("Total normal value of package inclusions", margin + 45, y);
        pdf.text(money(normalValue), right, y, { align: "right" });
        y += 7;
        pdf.text("Package price", margin + 45, y);
        pdf.text(money(packagePrice), right, y, { align: "right" });
        y += 8;
        pdf.setFont("helvetica", "bold");
        pdf.setTextColor(15, 130, 85);
        pdf.text("TOTAL CUSTOMER SAVING", margin + 45, y);
        pdf.text(money(savings), right, y, { align: "right" });
        y += 8;
        pdf.setFontSize(12);
        pdf.setTextColor(15, 38, 61);
        pdf.text("PACKAGE PRICE TO PAY", margin + 45, y);
        pdf.text(money(packagePrice), right, y, { align: "right" });
      } else {
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(9);
        pdf.setTextColor(45, 50, 55);
        pdf.text(customService ? "Price: Subject to assessment and confirmation" : `Indicative price: ${money(servicePrice)}`, margin, y);
        y += 10;
      }

      if (packageNotes) {
        ensureSpace(24);
        y += 7;
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(9);
        pdf.setTextColor(25, 40, 55);
        pdf.text("CUSTOMISATION / SCOPE NOTES", margin, y);
        y += 5;
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);
        pdf.setTextColor(70, 75, 80);
        const notes = pdf.splitTextToSize(packageNotes, right - margin);
        pdf.text(notes, margin, y);
        y += notes.length * 4;
      }

      ensureSpace(24);
      y += 10;
      pdf.setDrawColor(220, 220, 220);
      pdf.line(margin, y, right, y);
      y += 6;
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(7.5);
      pdf.setTextColor(100, 105, 110);
      const disclaimer = "This is an indicative quotation based on the selected website package or service. Complimentary services are charged at KES 0. Final scope and price may be confirmed with the client where property size, condition or custom requirements affect delivery. This document is not a booking confirmation.";
      pdf.text(pdf.splitTextToSize(disclaimer, right - margin), margin, y);
      pdf.setFontSize(8);
      pdf.text("+254 796 563 741 · www.conceptcleaningservices.co.ke", margin, 287);
      const filename = `Concept-${quotationNumber}.pdf`;
      const pdfBlob = pdf.output("blob");
      const pdfUrl = URL.createObjectURL(pdfBlob);
      setQuotationPdfUrl(pdfUrl);
      setQuotationFilename(filename);
      setSavedQuotationNumber(String(quotationNumber));
      pdf.save(filename);
      toast.success(`Quotation ${quotationNumber} is ready to view and download.`);
    } catch (err: any) {
      console.error("Quotation PDF generation failed:", err);
      toast.error(err?.message || "We couldn't generate your quotation. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHead title="Generate a Quotation | Concept Cleaning Services" description="Generate an itemised indicative cleaning quotation from Concept Cleaning Services." canonical="https://www.conceptcleaningservices.co.ke/quote" noIndex />
      <main className="min-h-[75vh] bg-cream px-4 py-12 pt-28 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-2xl">
          <div className="mb-7 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-gold shadow-sm"><FileText className="h-7 w-7" /></div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-gold">Concept Cleaning Services</p>
            <h1 className="font-display text-3xl font-bold text-primary sm:text-4xl">Generate your quotation</h1>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-muted-foreground">Enter your contact details to generate an itemised quotation. No account or booking is required.</p>
          </div>
          <section className="overflow-hidden rounded-3xl border border-gold/20 bg-card shadow-lg">
            <div className="border-b border-border bg-gradient-to-r from-primary to-primary/90 p-6 text-primary-foreground sm:p-7">
              <p className="text-xs font-semibold uppercase tracking-widest text-gold">Your selection</p>
              <h2 className="mt-2 text-xl font-bold">{catalogueLoading ? "Loading selection…" : title}</h2>
              {selectedBundle && <p className="mt-1 text-sm text-primary-foreground/80">Package price: {money(packagePrice)}</p>}
              {!selectedBundle && selectedService && <p className="mt-1 text-sm text-primary-foreground/80">{customService ? "Custom quotation" : `Indicative price: ${money(servicePrice)}`}</p>}
            </div>
            <div className="space-y-6 p-6 sm:p-8">
              {catalogueLoading ? (
                <div className="flex items-center justify-center gap-3 py-8 text-sm text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /> Loading your selection…</div>
              ) : error || !validSelection ? (
                <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-5 text-sm text-destructive">{error || "We couldn't identify the selected service or package. Please return to its page and try again."}<Button variant="outline" className="mt-4" onClick={() => navigate("/packages")}>Browse packages</Button></div>
              ) : (
                <>
                  {selectedBundle && <div className="rounded-2xl border border-border p-4">
                    <h3 className="font-semibold text-primary">Package breakdown</h3>
                    <div className="mt-3 space-y-2">
                      {packageLines.map((line, index) => <div key={index} className="flex items-start justify-between gap-3 text-sm">
                        <div><p className="font-medium">{line.label} {line.complimentary && <span className="text-emerald-700">· FREE</span>}</p><p className="text-xs text-muted-foreground">Qty {line.quantity} · Normal value {line.normalValue > 0 ? money(line.normalValue) : "Pending"}</p></div>
                        <p className={line.complimentary ? "font-semibold text-emerald-700" : "text-muted-foreground"}>{line.complimentary ? "KES 0" : "In package"}</p>
                      </div>)}
                    </div>
                    <div className="mt-4 border-t pt-3 text-sm">
                      <div className="flex justify-between"><span>Normal value</span><strong>{money(normalValue)}</strong></div>
                      <div className="mt-1 flex justify-between"><span>Package price</span><strong>{money(packagePrice)}</strong></div>
                      <div className="mt-2 flex justify-between text-emerald-700"><span className="font-bold">You save</span><strong>{money(savings)}</strong></div>
                    </div>
                  </div>}
                  <form onSubmit={(event) => { event.preventDefault(); downloadQuotation(); }} className="space-y-4">
                    <div><label htmlFor="quote-name" className="mb-2 block text-sm font-semibold text-primary">Your name</label><div className="relative"><UserRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input id="quote-name" required autoComplete="name" className="h-12 pl-10" placeholder="Enter your full name" value={name} onChange={(event) => setName(event.target.value)} /></div></div>
                    <div><label htmlFor="quote-phone" className="mb-2 block text-sm font-semibold text-primary">Phone number</label><div className="relative"><Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input id="quote-phone" type="tel" inputMode="tel" autoComplete="tel" required className="h-12 pl-10" placeholder="+254 7XX XXX XXX" value={phone} onChange={(event) => setPhone(event.target.value)} /></div></div>
                    <div><label htmlFor="quote-location" className="mb-2 block text-sm font-semibold text-primary">Location</label><div className="relative"><MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input id="quote-location" required autoComplete="address-level2" className="h-12 pl-10" placeholder="e.g. Kilimani, Nairobi" value={location} onChange={(event) => setLocation(event.target.value)} /></div></div>
                    <Button type="submit" disabled={submitting} className="h-12 w-full rounded-full">{submitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generating quotation…</> : <><Download className="mr-2 h-4 w-4" /> Generate & download quotation <ArrowRight className="ml-2 h-4 w-4" /></>}</Button>
                  </form>
                  <div className="flex items-start gap-2 border-t border-border pt-4 text-xs leading-5 text-muted-foreground"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> Generating a quotation does not create a booking, job or payment request. You can book separately whenever you are ready.</div>
                </>
              )}
            </div>
          </section>
          {quotationPdfUrl && (
            <section className="mt-6 overflow-hidden rounded-3xl border border-gold/20 bg-card shadow-lg" aria-live="polite">
              <div className="flex flex-col gap-3 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-gold">Quotation generated successfully</p>
                  <h2 className="mt-1 text-lg font-bold text-primary">Quotation {savedQuotationNumber}</h2>
                  <p className="text-sm text-muted-foreground">Your PDF is ready. You can view it below or download a copy.</p>
                </div>
                <a href={quotationPdfUrl} download={quotationFilename} className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90">
                  <Download className="h-4 w-4" /> Download PDF
                </a>
              </div>
              <div className="bg-muted/30 p-2 sm:p-4">
                <iframe
                  title={`Quotation ${savedQuotationNumber} PDF preview`}
                  src={quotationPdfUrl}
                  className="h-[70vh] min-h-[480px] w-full rounded-xl border border-border bg-white"
                />
                <p className="px-2 pt-3 text-center text-xs text-muted-foreground">If your phone does not display the preview, use Download PDF above to open it in your PDF reader.</p>
              </div>
            </section>
          )}
        </div>
      </main>
    </>
  );
};

export default QuoteRequest;
