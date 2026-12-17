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
import { getRewardTier } from "@/lib/rewards";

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
  const customPackageRequested = params.get("customPackage") === "1";
  const requestedCustomItems = useMemo(() => new Map(params.getAll("customItem").map((entry) => {
    const split = entry.lastIndexOf(":");
    return [entry.slice(0, split), Math.max(1, Number(entry.slice(split + 1)) || 1)] as const;
  }).filter(([id]) => Boolean(id))), [params]);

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
  const customPackageLines = useMemo(() => {
    if (!customPackageRequested) return [];
    return services.filter((service) => requestedCustomItems.has(String(service.id))).map((service) => {
      const quantity = requestedCustomItems.get(String(service.id)) ?? 1;
      const pricingModel = String(service.pricing_model ?? service.price_type ?? "").toLowerCase();
      const baseUnitPrice = Number(service.base_price ?? service.price_value ?? 0);
      const maximumPrice = Number(service.price_max ?? 0);
      const hasRange = pricingModel === "range" && maximumPrice > baseUnitPrice;
      const unitPrice = hasRange ? (baseUnitPrice + maximumPrice) / 2 : baseUnitPrice;
      const pricePending = pricingModel === "custom" || (pricingModel === "range" && !hasRange) || unitPrice <= 0;
      return {
        label: String(service.name ?? "Selected service"),
        quantity,
        unitPrice: pricePending ? 0 : unitPrice,
        total: pricePending ? 0 : unitPrice * quantity,
        pricePending,
        description: pricePending ? "Price to be confirmed by our team" : hasRange ? "Indicative midpoint of the published range; final amount confirmed by our team" : pricingModel === "per_sqm" ? "Indicative rate per square metre" : pricingModel === "per_unit" ? `Indicative rate per ${service.pricing_unit || "unit"}` : "Indicative service price",
      };
    });
  }, [customPackageRequested, requestedCustomItems, services]);

  const title = customPackageRequested ? "Custom cleaning package" : selectedBundle?.title || selectedService?.name || serviceName || "Selected service";
  const validSelection = customPackageRequested ? customPackageLines.length > 0 : Boolean(selectedBundle || selectedService);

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
  const customPackagePrice = customPackageLines.reduce((sum, line) => sum + line.total, 0);
  const servicePrice = customPackageRequested ? customPackagePrice : Number(selectedService?.price_value ?? 0);
  const customService = customPackageRequested || selectedService?.price_type === "custom";
  const eligibleRewardTier = getRewardTier(selectedBundle ? packagePrice : servicePrice);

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
      const quotationLineItems = customPackageRequested
        ? customPackageLines.map((line) => ({
            name: line.label,
            description: line.description,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            total: line.total,
          }))
        : selectedBundle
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
      // Rewards are based on the final agreed service charge, not reference values,
      // package list prices, or separate transport/other fees.
      const rewardLineItems = (eligibleRewardTier?.items ?? []).map((gift) => ({
        name: gift,
        description: "Complimentary detergent gift — FREE (KES 0)",
        quantity: 1,
        unitPrice: 0,
        total: 0,
      }));
      quotationLineItems.push(...rewardLineItems);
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

      // Match the ERP quotation PDF's charcoal, ivory and champagne layout.
      const pdf = new jsPDF({ unit: "mm", format: "a4" });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 16;
      const tableWidth = pageWidth - margin * 2;
      const right = pageWidth - margin;
      const C = {
        charcoal: [43, 43, 40] as [number, number, number],
        champagne: [190, 158, 105] as [number, number, number],
        ink: [48, 47, 43] as [number, number, number],
        muted: [119, 114, 103] as [number, number, number],
        ivory: [248, 246, 240] as [number, number, number],
        zebra: [250, 249, 246] as [number, number, number],
        border: [229, 224, 213] as [number, number, number],
        white: [255, 255, 255] as [number, number, number],
      };
      const moneyPdf = (amount: number) => Number(amount || 0).toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const setText = (rgb: [number, number, number]) => pdf.setTextColor(rgb[0], rgb[1], rgb[2]);
      const setFill = (rgb: [number, number, number]) => pdf.setFillColor(rgb[0], rgb[1], rgb[2]);
      const setDraw = (rgb: [number, number, number]) => pdf.setDrawColor(rgb[0], rgb[1], rgb[2]);
      const ensureSpace = (height: number) => {
        if (y + height <= pageHeight - 35) return;
        pdf.addPage();
        y = 20;
      };
      let y = 12;

      // ERP header: ivory corner wash, champagne top rule, logo tile and company details.
      setFill(C.ivory);
      pdf.triangle(0, 0, 92, 0, 0, 38, "F");
      setFill(C.champagne);
      pdf.rect(0, 0, pageWidth, 2, "F");
      setDraw(C.charcoal);
      pdf.setLineWidth(0.6);
      pdf.roundedRect(margin, y, 22, 22, 2, 2, "S");
      setText(C.charcoal);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(11);
      pdf.text("CCS", margin + 11, y + 13.5, { align: "center" });
      pdf.setFontSize(13);
      pdf.text("CONCEPT CLEANING SERVICES", margin + 28, y + 8);
      pdf.setFont("helvetica", "italic");
      pdf.setFontSize(7.5);
      setText(C.muted);
      pdf.text("Spotless Spaces. Healthier Living.", margin + 28, y + 13);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(9);
      setText(C.charcoal);
      pdf.text("CONCEPT CLEANING SERVICES", right, y + 2, { align: "right" });
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(7.5);
      setText(C.ink);
      ["Nairobi, Kenya", "+254 796 563 741", "info.conceptcleaningkenya@gmail.com", "www.conceptcleaningservices.co.ke"].forEach((line, index) => {
        pdf.text(line, right, y + 7 + index * 3.8, { align: "right" });
      });
      y += 30;
      setDraw(C.border);
      pdf.setLineWidth(0.3);
      pdf.line(margin, y, right, y);
      y += 8;

      // Prepared-for block and quotation title, following the ERP document hierarchy.
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(8);
      setText(C.champagne);
      pdf.text("PREPARED FOR", margin, y);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(10);
      setText(C.ink);
      pdf.text(name.trim().toUpperCase(), margin, y + 5);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8.5);
      setText(C.ink);
      pdf.text(phone.trim(), margin, y + 9.2);
      pdf.text(location.trim(), margin, y + 13.4);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(19);
      setText(C.charcoal);
      pdf.text("Quotation", right, y + 6, { align: "right" });
      pdf.setFontSize(8);
      pdf.setFont("helvetica", "normal");
      setText(C.muted);
      pdf.text(`# ${quotationNumber}`, right, y + 12, { align: "right" });
      y += 24;

      // ERP-style metadata strip.
      const meta = [
        ["DATE", new Date().toLocaleDateString("en-KE")],
        ["SERVICE", String(title).slice(0, 28)],
        ["PREPARED BY", "Concept Cleaning Services"],
        ["VALID UNTIL", "30 days from issue"],
      ];
      setDraw(C.border);
      setFill(C.white);
      pdf.rect(margin, y, tableWidth, 14, "FD");
      const metaWidth = tableWidth / meta.length;
      meta.forEach(([label, value], index) => {
        const x = margin + metaWidth * index + 4;
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(7);
        setText(C.champagne);
        pdf.text(label, x, y + 5);
        pdf.setFontSize(8.5);
        setText(C.ink);
        pdf.text(pdf.splitTextToSize(value, metaWidth - 8)[0], x, y + 10.5);
        if (index > 0) {
          setDraw(C.border);
          pdf.line(margin + metaWidth * index, y + 2, margin + metaWidth * index, y + 12);
        }
      });
      y += 20;

      // ERP client-details section bar.
      setFill(C.ivory);
      pdf.rect(margin, y, tableWidth, 7, "F");
      setFill(C.champagne);
      pdf.rect(margin, y, 1.4, 7, "F");
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(7.5);
      setText(C.ink);
      pdf.text("QUOTATION DETAILS", margin + 4, y + 4.7);
      y += 13;

      // ERP services table with charcoal header, champagne top edge and zebra rows.
      const columns = [
        { label: "#", pct: 0.05, align: "left" as const },
        { label: "SERVICE", pct: 0.24, align: "left" as const },
        { label: "DESCRIPTION", pct: 0.28, align: "left" as const },
        { label: "QTY", pct: 0.08, align: "right" as const },
        { label: "UNIT PRICE", pct: 0.13, align: "right" as const },
        { label: "DISCOUNT", pct: 0.10, align: "right" as const },
        { label: "TOTAL", pct: 0.12, align: "right" as const },
      ];
      let colX = margin;
      const positioned = columns.map((column) => {
        const width = tableWidth * column.pct;
        const result = { ...column, x: colX, width };
        colX += width;
        return result;
      });
      const tableHeader = () => {
        setFill(C.charcoal);
        pdf.rect(margin, y, tableWidth, 8, "F");
        setFill(C.champagne);
        pdf.rect(margin, y, tableWidth, 0.8, "F");
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(7);
        setText(C.white);
        positioned.forEach((column) => {
          const tx = column.align === "right" ? column.x + column.width - 2.5 : column.x + 2.5;
          pdf.text(column.label, tx, y + 5.4, { align: column.align });
        });
        y += 8;
      };
      tableHeader();
      const rows = quotationLineItems.map((item) => ({
        name: item.name,
        description: item.description || "",
        quantity: Number(item.quantity || 1),
        unitPrice: Number(item.unitPrice || 0),
        total: Number(item.total || 0),
      }));
      rows.forEach((item, index) => {
        const nameLines = pdf.splitTextToSize(item.name, positioned[1].width - 6);
        const descLines = pdf.splitTextToSize(item.description, positioned[2].width - 6);
        const rowHeight = Math.max(9, Math.max(nameLines.length, descLines.length, 1) * 4.4 + 3);
        if (y + rowHeight > pageHeight - 35) {
          pdf.addPage();
          y = 20;
          tableHeader();
        }
        if (index % 2 === 1) {
          setFill(C.zebra);
          pdf.rect(margin, y, tableWidth, rowHeight, "F");
        }
        setDraw(C.border);
        pdf.setLineWidth(0.15);
        pdf.line(margin, y + rowHeight, right, y + rowHeight);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);
        setText(C.ink);
        pdf.text(String(index + 1), positioned[0].x + 2.5, y + 5.5);
        pdf.setFont("helvetica", "bold");
        pdf.text(nameLines, positioned[1].x + 2.5, y + 5.5);
        pdf.setFont("helvetica", "normal");
        setText(C.muted);
        pdf.text(descLines, positioned[2].x + 2.5, y + 5.5);
        setText(C.ink);
        pdf.text(String(item.quantity), positioned[3].x + positioned[3].width - 2.5, y + 5.5, { align: "right" });
        pdf.text(moneyPdf(item.unitPrice), positioned[4].x + positioned[4].width - 2.5, y + 5.5, { align: "right" });
        pdf.text("—", positioned[5].x + positioned[5].width - 2.5, y + 5.5, { align: "right" });
        pdf.setFont("helvetica", "bold");
        pdf.text(moneyPdf(item.total), positioned[6].x + positioned[6].width - 2.5, y + 5.5, { align: "right" });
        y += rowHeight;
      });
      setDraw(C.border);
      pdf.setLineWidth(0.4);
      pdf.rect(margin, y - 8 - rows.reduce((height, item) => height + Math.max(9, Math.max(pdf.splitTextToSize(item.name, positioned[1].width - 6).length, pdf.splitTextToSize(item.description, positioned[2].width - 6).length, 1) * 4.4 + 3), 0), tableWidth, 8 + rows.reduce((height, item) => height + Math.max(9, Math.max(pdf.splitTextToSize(item.name, positioned[1].width - 6).length, pdf.splitTextToSize(item.description, positioned[2].width - 6).length, 1) * 4.4 + 3), 0), "S");
      y += 6;

      // ERP totals card: amount-in-words panel beside the totals, charcoal grand-total row.
      const subtotalForQuote = quotationSubtotal;
      const discountForQuote = quotationDiscount;
      const totalForQuote = selectedBundle ? packagePrice : servicePrice;
      const summaryHeight = 28;
      ensureSpace(summaryHeight + 12);
      const summaryWidth = tableWidth * 0.45;
      const summaryX = margin + tableWidth - summaryWidth;
      const wordsWidth = tableWidth - summaryWidth - 4;
      setDraw(C.border);
      setFill([250, 247, 239]);
      pdf.rect(margin, y, wordsWidth, summaryHeight, "FD");
      setDraw(C.champagne);
      pdf.rect(summaryX, y, summaryWidth, summaryHeight, "FD");
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(7);
      setText(C.champagne);
      pdf.text("AMOUNT IN WORDS", margin + 3, y + 5);
      pdf.setFont("helvetica", "italic");
      pdf.setFontSize(8);
      setText(C.ink);
      const amountWords = `Kenya Shillings ${Math.floor(totalForQuote).toLocaleString("en-KE")} Only`;
      pdf.text(pdf.splitTextToSize(amountWords, wordsWidth - 6), margin + 3, y + 11);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8);
      setText(C.ink);
      pdf.text("Subtotal", summaryX + 4, y + 6);
      pdf.text(`KES ${moneyPdf(subtotalForQuote)}`, right - 4, y + 6, { align: "right" });
      pdf.text("Discount / savings", summaryX + 4, y + 13);
      pdf.text(`KES ${moneyPdf(discountForQuote)}`, right - 4, y + 13, { align: "right" });
      setFill(C.charcoal);
      pdf.rect(summaryX, y + 17, summaryWidth, 11, "F");
      setFill(C.champagne);
      pdf.rect(summaryX, y + 17, 1.2, 11, "F");
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(9);
      setText(C.white);
      pdf.text("GRAND TOTAL", summaryX + 4, y + 24);
      pdf.text(`KES ${moneyPdf(totalForQuote)}`, right - 4, y + 24, { align: "right" });
      y += summaryHeight + 7;

      if (packageNotes) {
        ensureSpace(25);
        setFill(C.ivory);
        pdf.rect(margin, y, tableWidth, 7, "F");
        setFill(C.champagne);
        pdf.rect(margin, y, 1.4, 7, "F");
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(7.5);
        setText(C.ink);
        pdf.text("SCOPE / CUSTOMISATION NOTES", margin + 4, y + 4.7);
        y += 11;
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);
        setText(C.ink);
        const notes = pdf.splitTextToSize(packageNotes, tableWidth - 8);
        pdf.text(notes, margin + 4, y);
        y += notes.length * 4 + 6;
      }

      // ERP-style terms panel and dark footer band.
      ensureSpace(36);
      setDraw(C.border);
      setFill(C.white);
      pdf.rect(margin, y, tableWidth, 23, "FD");
      setFill(C.charcoal);
      pdf.rect(margin, y, 1.5, 23, "F");
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(8);
      setText(C.charcoal);
      pdf.text("TERMS & CONDITIONS", margin + 5, y + 5.5);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(7.4);
      setText(C.ink);
      const disclaimer = "This is an indicative quotation based on the selected website package or service. Complimentary services are charged at KES 0. Final scope and price may be confirmed where property size, condition or custom requirements affect delivery. This document is not a booking confirmation.";
      pdf.text(pdf.splitTextToSize(disclaimer, tableWidth - 10), margin + 5, y + 10);
      y += 29;
      setText(C.muted);
      pdf.setFontSize(7);
      pdf.text(`Quotation ${quotationNumber} · Generated ${new Date().toLocaleString("en-KE")}`, margin, Math.min(y, pageHeight - 16));
      setFill(C.charcoal);
      pdf.rect(0, pageHeight - 10, pageWidth, 10, "F");
      setFill(C.champagne);
      pdf.rect(0, pageHeight - 11.2, pageWidth, 1.2, "F");
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(7);
      setText(C.white);
      pdf.text("+254 796 563 741  ·  info.conceptcleaningkenya@gmail.com  ·  www.conceptcleaningservices.co.ke", pageWidth / 2, pageHeight - 4, { align: "center" });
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
              {customPackageRequested && <p className="mt-1 text-sm text-primary-foreground/80">Custom package · {customPackageLines.length} services · Indicative total: {money(servicePrice)}</p>}
              {!selectedBundle && !customPackageRequested && selectedService && <p className="mt-1 text-sm text-primary-foreground/80">{customService ? "Custom quotation" : `Indicative price: ${money(servicePrice)}`}</p>}
            </div>
            <div className="space-y-6 p-6 sm:p-8">
              {catalogueLoading ? (
                <div className="flex items-center justify-center gap-3 py-8 text-sm text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /> Loading your selection…</div>
              ) : error || !validSelection ? (
                <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-5 text-sm text-destructive">{error || "We couldn't identify the selected service or package. Please return to its page and try again."}<Button variant="outline" className="mt-4" onClick={() => navigate("/packages")}>Browse packages</Button></div>
              ) : (
                <>
                  {customPackageRequested && <div className="rounded-2xl border border-border p-4">
                    <h3 className="font-semibold text-primary">Your custom package breakdown</h3>
                    <div className="mt-3 space-y-3">
                      {customPackageLines.map((line, index) => <div key={index} className="flex items-start justify-between gap-3 border-b border-border/70 pb-2 text-sm last:border-0">
                        <div><p className="font-medium">{line.label}</p><p className="text-xs text-muted-foreground">Quantity {line.quantity} · {line.description}</p></div>
                        <p className="shrink-0 font-semibold">{line.pricePending ? "To confirm" : money(line.total)}</p>
                      </div>)}
                    </div>
                    <div className="mt-3 flex justify-between border-t pt-3 text-sm"><span className="font-semibold">Indicative priced services</span><strong>{money(customPackagePrice)}</strong></div>
                    <p className="mt-2 text-xs text-muted-foreground">Services marked “To confirm” will be assessed by our team. The final agreed service total may differ from this indicative amount.</p>
                  </div>}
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
                  {eligibleRewardTier && <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
                    <div className="flex items-center gap-2">
                      <span className="text-lg" aria-hidden="true">🎁</span>
                      <h3 className="font-semibold text-emerald-900">Your complimentary detergent gifts</h3>
                    </div>
                    <p className="mt-1 text-xs text-emerald-800">Earned on your service total of {money(selectedBundle ? packagePrice : servicePrice)}. All gifts are FREE and will appear on your quotation at KES 0.</p>
                    <ul className="mt-3 space-y-1.5 text-sm text-emerald-900">
                      {eligibleRewardTier.items.map((gift) => <li key={gift} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 shrink-0" />{gift}</li>)}
                    </ul>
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
