import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, CheckCircle2, Gift, Loader2, MessageCircle, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import PageHead from "@/components/PageHead";
import { fetchWebsiteCatalogue } from "@/lib/website-service-intake";
import { whatsappLink } from "@/lib/whatsapp";
import { useCurrency } from "@/contexts/CurrencyContext";

const packageSlug = (bundle: any) => String(bundle.offer_key ?? bundle.title).trim().toLowerCase()
  .replace(/_/g, "-").replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");

const PACKAGE_IMAGE_FALLBACK = "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=80";
const handlePackageImageError = (event: React.SyntheticEvent<HTMLImageElement>) => {
  const image = event.currentTarget;
  if (image.dataset.fallbackApplied !== "true") {
    image.dataset.fallbackApplied = "true";
    image.src = PACKAGE_IMAGE_FALLBACK;
  } else {
    image.style.visibility = "hidden";
  }
};

const fieldClass = "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10";
const imageFor = (label: string) => {
  const value = label.toLowerCase();
  if (/fumig|pest|cockroach|bedbug|termite|rodent/.test(value)) return "https://fumigacionpanama.com/wp-content/uploads/2025/08/fumigaciones-panama-control-de-plagas-panama.jpg";
  if (/mattress/.test(value)) return "https://dolunayyikama.com/assets/service_yatak.png";
  if (/sofa|upholstery|curtain|fabric/.test(value)) return "https://efe-temizlik.com.tr/uploads/1775815905868-be54o9.png";
  if (/carpet|rug/.test(value)) return "https://images.leadconnectorhq.com/image/f_webp/q_80/r_1200/u_https%3A/assets.cdn.filesafe.space/CjrJD2ErR1xIovjCzjTs/media/69af2ec4248bef4d680b3a98.jpg";
  if (/car interior|vehicle|auto/.test(value)) return "https://www.gtaworks.com/services/shampoo.jpg";
  if (/post.?construction|move.?in|move.?out|handover/.test(value)) return "https://www.freshcarecleaning.com/img/construction_cleanup.png";
  if (/cabro|paving|outdoor|compound/.test(value)) return "https://www.binx.ca/images/optimized/pressure-patio-stones.png";
  return "https://images.unsplash.com/photo-1758272421516-9593de0fb5bf?auto=format&fit=crop&fm=webp&w=900&q=65";
};

const QuantityControl = ({ value, onChange, min = 0, max = 99 }: { value: number; onChange: (value: number) => void; min?: number; max?: number }) => (
  <div className="inline-flex items-center gap-3 rounded-full border border-slate-200 bg-white p-1">
    <button type="button" aria-label="Decrease quantity" disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))} className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-700 disabled:opacity-40"><Minus className="h-4 w-4" /></button>
    <span className="min-w-6 text-center text-base font-bold tabular-nums text-slate-900">{value}</span>
    <button type="button" aria-label="Increase quantity" disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))} className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white disabled:opacity-40"><Plus className="h-4 w-4" /></button>
  </div>
);

const PackageDetail = () => {
  const { id = "" } = useParams();
  const { formatCurrency } = useCurrency();
  const [bundle, setBundle] = useState<any | null>(null);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [sofaSeats, setSofaSeats] = useState(5);
  const [mattressSize, setMattressSize] = useState("4x6");
  const [mattressQty, setMattressQty] = useState(1);
  const [freeCarpets, setFreeCarpets] = useState(1);
  const [carpetSize, setCarpetSize] = useState("4x6");
  const [propertySize, setPropertySize] = useState("1 Bedroom");
  const [homeSofaSeats, setHomeSofaSeats] = useState(5);
  const [homeCarpetSize, setHomeCarpetSize] = useState("4x6");
  const [bedbugMattressSize, setBedbugMattressSize] = useState("4x6");

  useEffect(() => {
    let active = true;
    fetchWebsiteCatalogue()
      .then(({ bundles, services: catalogueServices }) => {
        if (!active) return;
        const selected = bundles.find((item: any) => packageSlug(item) === id || String(item.id) === id);
        setBundle(selected ?? null);
        setServices(catalogueServices ?? []);
        if (selected) {
          setQuantities(Object.fromEntries((selected.items ?? []).map((item: any, index: number) => [
            String(item.id ?? item.service_id ?? index), Math.max(0, Number(item.quantity ?? 1)),
          ])));
          if (packageSlug(selected) !== id) window.history.replaceState({}, "", `/packages/${packageSlug(selected)}`);
        } else {
          setError("This package could not be found. Please return to the packages page.");
        }
      })
      .catch((err) => {
        console.error("Could not load package details:", err);
        if (active) setError("We couldn't load this package right now. Please try again shortly.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  const items = useMemo(() => {
    if (!bundle) return [];
    return (bundle.items ?? []).map((item: any, index: number) => {
      const serviceId = item.service_id ?? item.serviceId ?? item.service?.id ?? null;
      const label = item.item_label || item.service_name || item.service?.name || "Included service";
      const match = services.find((service: any) =>
        (serviceId && String(service.id) === String(serviceId)) ||
        String(service.name ?? "").trim().toLowerCase() === String(label).trim().toLowerCase()
      );
      const relationship = String(item.relationship ?? item.service_relationship ?? "").toLowerCase();
      const complimentary = relationship === "included" || Boolean(item.is_complimentary ?? item.complimentary ?? item.is_free ?? item.free) || /\b(complimentary|free)\b/i.test(String(label));
      const key = String(item.id ?? serviceId ?? index);
      // Package item prices are authoritative. Complimentary reference values are separate from the KES 0 charge.
      const unitPrice = complimentary
        ? Number(item.reference_unit_value ?? 0)
        : Number(item.individual_price ?? 0);
      return {
        key, label, quantity: Math.max(1, Number(item.quantity ?? 1)),
        size: item.size_label ?? item.size ?? null,
        description: match?.description || match?.short_description || item.description || "",
        category: match?.category || item.category || "",
        image: match?.image_url || null,
        serviceId: match?.id ?? serviceId,
        relationship, complimentary,
        unitPrice,
      };
    });
  }, [bundle, services]);

  const offerKey = String(bundle?.offer_key ?? "").toLowerCase();
  const isComfortPackage = offerKey === "december_comfort_freshness" || /comfort\\s*&\\s*freshness/i.test(String(bundle?.title ?? ""));
  const isCompleteHomeRefresh = offerKey === "december_complete_home_refresh";
  const isBedbugPackage = offerKey === "december_bedbug_free_home";
  const isCockroachPackage = offerKey === "december_cockroach_free_home";
  const isCustomSpecialPackage = isCompleteHomeRefresh || isBedbugPackage || isCockroachPackage;
  const sofaBase = Number(services.find((s: any) => /5\s*seater sofa/i.test(s.name) && s.is_active)?.price_value ?? 3500);
  const sofaRate = sofaBase / 5;
  const mattressOptions = services
    .filter((s: any) => s.is_active && /mattress cleaning/i.test(s.name) && /\d+x\d+/i.test(s.name))
    .map((s: any) => ({ size: (s.name.match(/\d+x\d+/i) ?? [""])[0].toLowerCase(), price: Number(s.price_value ?? 0), id: s.id }))
    .sort((a: any, b: any) => a.size.localeCompare(b.size));
  const selectedMattress = mattressOptions.find((option: any) => option.size === mattressSize) ?? mattressOptions.find((option: any) => option.size === "4x6");
  const bedbugMattress = mattressOptions.find((option: any) => option.size === bedbugMattressSize) ?? mattressOptions.find((option: any) => option.size === "4x6");
  const carpetOptions = [
    { size: "4x6", label: "4 × 6 ft" },
    { size: "5x8", label: "5 × 8 ft" },
    { size: "6x9", label: "6 × 9 ft" },
    { size: "large", label: "Large / other size" },
  ];
  const carpetPriceForSize = (size: string) => {
    const sizePattern = size === "large" ? /large|other/i : new RegExp(size.replace("x", "\\s*[x×]\\s*"), "i");
    const match = services.find((service: any) =>
      service.is_active && /carpet cleaning/i.test(String(service.name ?? "")) && sizePattern.test(String(service.name ?? ""))
    );
    return Number(match?.price_value ?? (size === "4x6" ? carpetUnitPrice : 0));
  };
  const deepCleanPrices: Record<string, number> = {
    "Bedsitter": 2000, "1 Bedroom": 6000, "2 Bedrooms": 7000, "3 Bedrooms": 8000, "4 Bedrooms": 12000, "5+ Bedrooms": 0,
  };
  const cataloguePrice = (pattern: RegExp) => Number(services.find((service: any) =>
    service.is_active && pattern.test(String(service.name ?? ""))
  )?.price_value ?? 0);
  const carpetUnitPrice = cataloguePrice(/carpet cleaning.*4x6|4x6.*carpet cleaning/i);
  const cockroachUnitPrice = cataloguePrice(/cockroach/i);
  const vacuumUnitPrice = cataloguePrice(/vacuum(?:ing| cleaning)/i);
  const paidLines = isComfortPackage
    ? [
        { label: "Sofa cleaning", detail: `${sofaSeats} seats × ${formatCurrency(sofaRate)} per seat`, quantity: sofaSeats, amount: sofaSeats * sofaRate },
        { label: "Mattress cleaning", detail: `${mattressQty} × ${mattressSize} mattress`, quantity: mattressQty, amount: mattressSize === "custom" ? 0 : mattressQty * Number(selectedMattress?.price ?? 0) },
      ]
    : isCompleteHomeRefresh
      ? [
          { label: "House deep cleaning", detail: propertySize, quantity: 1, amount: Number(deepCleanPrices[propertySize] ?? 6000) },
          { label: "Sofa cleaning", detail: `${homeSofaSeats} seats × ${formatCurrency(sofaRate)} per seat`, quantity: homeSofaSeats, amount: homeSofaSeats * sofaRate },
        ]
      : isBedbugPackage
        ? [{ label: "Bedbug treatment", detail: `Property size: ${propertySize}; final scope subject to inspection`, quantity: 1, amount: Number(bundle?.price_value ?? 5000) }]
        : isCockroachPackage
          ? [{ label: "Cockroach fumigation", detail: `Property size: ${propertySize}; starting scope is a bedsitter`, quantity: 1, amount: Number(bundle?.price_value ?? 5000) }]
          : items.filter((item: any) => !item.complimentary).map((item: any) => ({
              label: item.label, detail: item.size ? `${quantities[item.key] ?? item.quantity} × ${item.size}` : `Quantity: ${quantities[item.key] ?? item.quantity}`,
              quantity: quantities[item.key] ?? item.quantity,
              amount: (quantities[item.key] ?? item.quantity) * item.unitPrice,
            })).filter((line: any) => line.quantity > 0);
  const freeLines = isComfortPackage
    ? [{ label: "Carpet cleaning", detail: `${freeCarpets} complimentary carpet(s), ${carpetOptions.find((o) => o.size === carpetSize)?.label}`, quantity: freeCarpets, unitPrice: carpetPriceForSize(carpetSize), amount: freeCarpets * carpetPriceForSize(carpetSize) }]
    : isCompleteHomeRefresh
      ? [
          { label: "Carpet cleaning", detail: `1 complimentary carpet, ${carpetOptions.find((o) => o.size === homeCarpetSize)?.label}`, quantity: 1, unitPrice: carpetPriceForSize(homeCarpetSize), amount: carpetPriceForSize(homeCarpetSize) },
          { label: "Cockroach fumigation", detail: `1 complimentary treatment for the ${propertySize.toLowerCase()} property`, quantity: 1, unitPrice: cockroachUnitPrice, amount: cockroachUnitPrice },
        ]
      : isBedbugPackage
        ? [{ label: "Mattress cleaning", detail: `1 complimentary ${bedbugMattressSize} mattress`, quantity: 1, unitPrice: Number(mattressOptions.find((option: any) => option.size === bedbugMattressSize)?.price ?? 0), amount: Number(mattressOptions.find((option: any) => option.size === bedbugMattressSize)?.price ?? 0) }]
        : isCockroachPackage
          ? [{ label: "House vacuuming", detail: `Complimentary vacuuming for the agreed ${propertySize.toLowerCase()} property scope`, quantity: 1, unitPrice: vacuumUnitPrice, amount: vacuumUnitPrice }]
          : items.filter((item: any) => item.complimentary).map((item: any) => {
              const quantity = quantities[item.key] ?? item.quantity;
              return {
                label: item.label, detail: item.size ? `${quantity} × ${item.size}` : `Quantity: ${quantity}`,
                quantity, unitPrice: item.unitPrice, amount: quantity * item.unitPrice,
              };
            }).filter((line: any) => line.quantity > 0);

  const calculatedTotal = paidLines.reduce((sum: number, line: any) => sum + Number(line.amount ?? 0), 0);
  const startingPrice = Number(bundle?.price_value ?? 0);
  const showLivePrice = bundle?.price_mode === "starting_from" && startingPrice > 0;
  // The catalogue package price is authoritative at the package's default quantities.
  // Apply only quantity changes on top of that saved price so detail-page savings
  // remain consistent with the package listing.
  const quantityPriceAdjustment = items.length > 0 && !isCustomSpecialPackage
    ? items.filter((item: any) => !item.complimentary).reduce((sum: number, item: any) => {
        const baseQuantity = Math.max(0, Number(item.quantity ?? 1));
        const selectedQuantity = Math.max(0, Number(quantities[item.key] ?? baseQuantity));
        return sum + (selectedQuantity - baseQuantity) * Math.max(0, Number(item.unitPrice ?? 0));
      }, 0)
    : 0;
  const displayTotal = items.length > 0 && !isCustomSpecialPackage
    ? Math.max(0, startingPrice + quantityPriceAdjustment)
    : items.length > 0 || isComfortPackage || isCompleteHomeRefresh ? calculatedTotal : startingPrice;
  const complimentaryValue = freeLines.reduce((sum: number, line: any) => sum + Math.max(0, Number(line.amount ?? 0)), 0);
  const normalPackageValue = items.length
    ? items.reduce((sum: number, item: any) => sum + Math.max(0, Number(item.reference_unit_value ?? item.unitPrice ?? 0)) * Number(quantities[item.key] ?? item.quantity), 0)
    : displayTotal + complimentaryValue;
  const packageSavings = Math.max(0, normalPackageValue - displayTotal);
  const hasUnpricedComplimentary = freeLines.some((line: any) => Number(line.amount ?? 0) <= 0);
  const hasUnknownPrice = paidLines.some((line: any) => !Number.isFinite(line.amount) || line.amount <= 0);

  const whatsappMessage = () => {
    const paidQuantity = paidLines.reduce((sum: number, line: any) => sum + Number(line.quantity ?? 0), 0);
    const freeQuantity = freeLines.reduce((sum: number, line: any) => sum + Number(line.quantity ?? 0), 0);
    return [
      "HELLO CONCEPT CLEANING SERVICES",
      "I would like a quotation for the following package:",
      "",
      `PACKAGE: ${bundle.title}`,
      ...(isCustomSpecialPackage ? [`Property size: ${propertySize}`] : []),
      "",
      "PAID SERVICES",
      ...(paidLines.length ? paidLines.map((line: any) => `• ${line.label}: ${line.detail}${showLivePrice && line.amount ? ` — ${formatCurrency(line.amount)}` : ""}`) : ["• No paid services selected"]),
      `Paid service types: ${paidLines.length}`,
      `Paid quantity total: ${paidQuantity}`,
      "",
      "COMPLIMENTARY SERVICES (FREE)",
      ...(freeLines.length ? freeLines.map((line: any) => `• ${line.label}: ${line.detail} — Normal value: ${line.amount > 0 ? `${formatCurrency(line.amount)}` : "to be confirmed"}; package charge: ${formatCurrency(0)} (FREE)`) : ["• No complimentary services selected"]),
      `Complimentary service types: ${freeLines.length}`,
      `Complimentary quantity total: ${freeQuantity}`,
      "",
      isBedbugPackage || isCockroachPackage ? `STARTING PRICE: ${formatCurrency(startingPrice)} (final price depends on property size and inspection)` : showLivePrice && !hasUnknownPrice ? `INDICATIVE TOTAL: ${formatCurrency(displayTotal)}` : "PRICE: Please provide a personalised quotation.",
      ...(isCompleteHomeRefresh ? [`Sofa seat count: ${homeSofaSeats}`, `Complimentary carpet size: ${homeCarpetSize}`] : []),
      ...(isBedbugPackage ? [`Complimentary mattress size: ${bedbugMattressSize}`] : []),
      "Please confirm the final quotation and availability. Thank you.",
    ].join("\n");
  };


  const buildBookingUrl = (intent: "booking" | "quotation" = "booking") => {
    const params = new URLSearchParams();
    params.set("package", String(bundle.id));
    if (intent === "quotation") params.set("intent", "quotation");
    const quantitiesByService = new Map<string, number>();
    items.forEach((item: any) => {
      if (!item.serviceId) return;
      const serviceId = String(item.serviceId);
      const quantity = Math.max(item.quantity, Number(quantities[item.key] ?? item.quantity));
      quantitiesByService.set(serviceId, (quantitiesByService.get(serviceId) ?? 0) + quantity);
    });
    quantitiesByService.forEach((quantity, serviceId) => {
      params.append("serviceQty", `${serviceId}:${quantity}`);
    });
    const packageNotes = [
      `Package selected: ${bundle.title}`,
      paidLines.length ? `Paid package items: ${paidLines.map((line: any) => `${line.label} — ${line.detail}`).join("; ")}` : null,
      freeLines.length ? `Complimentary package items (package charge ${formatCurrency(0)}): ${freeLines.map((line: any) => `${line.label} — ${line.detail}`).join("; ")}` : null,
      isCustomSpecialPackage ? `Property size: ${propertySize}` : null,
      isCompleteHomeRefresh ? `Sofa seats: ${homeSofaSeats}; complimentary carpet size: ${homeCarpetSize}` : null,
      isBedbugPackage ? `Complimentary mattress size: ${bedbugMattressSize}` : null,
      isComfortPackage ? `Sofa seats: ${sofaSeats}; mattress size: ${mattressSize}; mattress quantity: ${mattressQty}; complimentary carpets: ${freeCarpets}; carpet size: ${carpetSize}` : null,
    ].filter(Boolean).join("\n");
    if (packageNotes) params.set("packageNotes", packageNotes);
    return `${intent === "quotation" ? "/quote" : "/booking"}?${params.toString()}`;
  };

  if (loading) return <div className="min-h-[60vh] flex items-center justify-center gap-3"><Loader2 className="w-5 h-5 animate-spin" /> Loading package details...</div>;
  if (error || !bundle) return <div className="min-h-[60vh] max-w-3xl mx-auto px-4 py-20 text-center"><p className="text-muted-foreground mb-5">{error || "Package not found."}</p><Button asChild><Link to="/packages">Back to Packages</Link></Button></div>;

  return (
    <div className="bg-[#fbfaf7]">
      <PageHead title={`${bundle.title} | Concept Cleaning Packages`} description={bundle.description || `Explore and customise the ${bundle.title} package from Concept Cleaning Services.`} canonical={`https://www.conceptcleaningservices.co.ke/packages/${packageSlug(bundle)}`} />
      <section className="relative overflow-hidden bg-foreground text-background pt-24 sm:pt-32 pb-12 sm:pb-16">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-amber-300 via-transparent to-transparent" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link to="/packages" className="inline-flex items-center gap-2 text-sm text-background/70 hover:text-background mb-7"><ArrowLeft className="w-4 h-4" /> All packages</Link>
          <div className="max-w-4xl">
            <p className="text-amber-200 text-xs sm:text-sm font-bold uppercase tracking-[0.2em] mb-4">Concept Cleaning · Curated package</p>
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold leading-tight text-white mb-5">{bundle.title}</h1>
            <p className="max-w-3xl text-white/80 text-base sm:text-lg leading-8">{bundle.description || "A considered combination of professional cleaning services, tailored to your home."}</p>
            <div className="mt-6 flex flex-wrap gap-3 text-xs sm:text-sm text-white/80">
              <span className="rounded-full border border-white/20 px-4 py-2">Professional care</span>
              <span className="rounded-full border border-white/20 px-4 py-2">Customisable quantities</span>
              <span className="rounded-full border border-white/20 px-4 py-2">WhatsApp quotation support</span>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 sm:px-6 lg:px-8 py-9 sm:py-14">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_390px] gap-7 lg:gap-10 items-start">
          <div className="space-y-7">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary mb-2">Your package, your choice</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-2">What your package includes</h2>
              <p className="text-sm sm:text-base text-slate-600 leading-7">Review the service cards, adjust the quantities and tell our sales team exactly what you need.</p>
            </div>

            {isComfortPackage ? (
              <div className="space-y-5">
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr]">
                    <img src={imageFor("sofa cleaning")} onError={handlePackageImageError} alt="Premium sofa upholstery cleaning" className="h-48 sm:h-full w-full object-cover" />
                    <div className="p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2"><span className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">Paid service · 01</span><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{formatCurrency(sofaRate)} per seat</span></div>
                      <h3 className="text-xl font-bold text-slate-900 mb-2">Professional sofa cleaning</h3>
                      <p className="text-sm leading-6 text-slate-600 mb-5">Deep upholstery cleaning for your sofa. The starting package includes 5 seats; adjust the seat count to match your furniture.</p>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div><p className="text-xs text-slate-500 mb-1">Number of seats</p><QuantityControl value={sofaSeats} min={1} max={30} onChange={setSofaSeats} /></div>
                        <p className="text-lg font-bold text-slate-900">{formatCurrency(sofaSeats * sofaRate)}</p>
                      </div>
                    </div>
                  </div>
                </motion.div>

                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr]">
                    <img src={imageFor("mattress cleaning")} onError={handlePackageImageError} alt="Professional mattress cleaning" className="h-48 sm:h-full w-full object-cover" />
                    <div className="p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2"><span className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">Paid service · 02</span><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">Size-based pricing</span></div>
                      <h3 className="text-xl font-bold text-slate-900 mb-2">Professional mattress cleaning</h3>
                      <p className="text-sm leading-6 text-slate-600 mb-5">Choose the mattress size and quantity. The starting package includes one standard 4×6 mattress.</p>
                      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] gap-3 items-end">
                        <label className="block"><span className="block text-xs text-slate-500 mb-1">Mattress size</span><select className={fieldClass} value={mattressSize} onChange={(e) => setMattressSize(e.target.value)}>{mattressOptions.map((option: any) => <option key={option.id} value={option.size}>{option.size.toUpperCase()} · {formatCurrency(option.price)}</option>)}<option value="custom">Custom size · quote required</option></select></label>
                        <div><p className="text-xs text-slate-500 mb-1">Quantity</p><QuantityControl value={mattressQty} min={1} max={30} onChange={setMattressQty} /></div>
                        <p className="text-lg font-bold text-slate-900 pb-2">{mattressSize === "custom" ? "Quote" : formatCurrency(mattressQty * Number(selectedMattress?.price ?? 0))}</p>
                      </div>
                    </div>
                  </div>
                </motion.div>

                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="overflow-hidden rounded-3xl border border-emerald-200 bg-white shadow-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr]">
                    <img src={imageFor("carpet cleaning")} onError={handlePackageImageError} alt="Complimentary carpet cleaning" className="h-48 sm:h-full w-full object-cover" />
                    <div className="p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2"><span className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-700">Complimentary service · 03</span><span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">FREE · Up to 2 carpets</span></div>
                      <h3 className="text-xl font-bold text-slate-900 mb-2">Complimentary carpet cleaning</h3>
                      <p className="text-sm leading-6 text-slate-600 mb-5">Choose up to two carpets to receive complimentary cleaning with this package. The free allowance is not added to your package price.</p>
                      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-end">
                        <label className="block"><span className="block text-xs text-slate-500 mb-1">Carpet size</span><select className={fieldClass} value={carpetSize} onChange={(e) => setCarpetSize(e.target.value)}>{carpetOptions.map((option) => <option key={option.size} value={option.size}>{option.label}</option>)}</select></label>
                        <div><p className="text-xs text-slate-500 mb-1">Free carpets (maximum 2)</p><QuantityControl value={freeCarpets} min={1} max={2} onChange={setFreeCarpets} /></div>
                      </div>
                      <p className="mt-3 text-sm font-semibold text-emerald-700">Normal value: {carpetPriceForSize(carpetSize) > 0 ? `${formatCurrency(freeCarpets * carpetPriceForSize(carpetSize))}` : "Value not yet configured"} · Package charge: {formatCurrency(0)}</p>
                    </div>
                  </div>
                </motion.div>
              </div>
            ) : (
              <div className="space-y-5">
                {isCustomSpecialPackage && (
                  <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary mb-2">Customise your package</p>
                    <h3 className="text-lg font-bold text-slate-900 mb-2">Tell us about your property</h3>
                    <p className="text-sm text-slate-600 leading-6 mb-4">Choose the property size and any service-specific details. Our team will confirm the final scope and quotation.</p>
                    <label className="block mb-4">
                      <span className="block text-xs font-semibold text-slate-600 mb-1.5">Property size</span>
                      <select className={fieldClass} value={propertySize} onChange={(e) => setPropertySize(e.target.value)}>
                        {["Bedsitter", "1 Bedroom", "2 Bedrooms", "3 Bedrooms", "4 Bedrooms", "5+ Bedrooms"].map((size) => <option key={size} value={size}>{size}</option>)}
                      </select>
                    </label>
                    {isCompleteHomeRefresh && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div><p className="text-xs font-semibold text-slate-600 mb-1.5">Number of sofa seats</p><QuantityControl value={homeSofaSeats} min={1} max={30} onChange={setHomeSofaSeats} /></div>
                        <label className="block"><span className="block text-xs font-semibold text-slate-600 mb-1.5">Complimentary carpet size</span><select className={fieldClass} value={homeCarpetSize} onChange={(e) => setHomeCarpetSize(e.target.value)}>{carpetOptions.map((option) => <option key={option.size} value={option.size}>{option.label}</option>)}</select></label>
                      </div>
                    )}
                    {isBedbugPackage && (
                      <label className="block"><span className="block text-xs font-semibold text-slate-600 mb-1.5">Complimentary mattress size (1 mattress)</span><select className={fieldClass} value={bedbugMattressSize} onChange={(e) => setBedbugMattressSize(e.target.value)}>{mattressOptions.map((option: any) => <option key={option.id} value={option.size}>{option.size.toUpperCase()}</option>)}<option value="custom">Custom size · quote required</option></select></label>
                    )}
                    {isCockroachPackage && <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Complimentary house vacuuming is included for the agreed property scope.</p>}
                  </div>
                )}
                <div className="space-y-4">
                {items.length === 0 && <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-7 text-slate-600">The package contents are being updated. Send an enquiry and our team will confirm the exact inclusions.</div>}
                {items.map((item: any, index: number) => (
                  <div key={item.key} className={`overflow-hidden rounded-3xl border bg-white shadow-sm ${item.complimentary ? "border-emerald-200" : "border-slate-200"}`}>
                    <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr]">
                      <img src={item.image || imageFor(item.label)} onError={handlePackageImageError} alt={item.label} className="h-40 sm:h-full w-full object-cover" />
                      <div className="p-5 sm:p-6">
                        <div className="flex flex-wrap items-center gap-2 mb-2"><span className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">Service · {String(index + 1).padStart(2, "0")}</span>{item.complimentary && <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">COMPLIMENTARY · FREE</span>}</div>
                        <h3 className="text-lg font-bold text-slate-900 mb-2">{item.label}</h3>
                        {item.category && <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">{item.category}</p>}
                        <p className="text-sm leading-6 text-slate-600 mb-4">{item.description || "Professional service delivered by the Concept Cleaning team."}</p>
                        {isCompleteHomeRefresh && /deep cleaning/i.test(item.label) && <p className="text-xs text-slate-600 mb-3">Selected scope: <strong>{propertySize}</strong></p>}
                        {isCompleteHomeRefresh && /sofa/i.test(item.label) && <p className="text-xs text-slate-600 mb-3">Selected sofa size: <strong>{homeSofaSeats} seats</strong></p>}
                        {isCompleteHomeRefresh && /carpet/i.test(item.label) && <p className="text-xs text-emerald-700 mb-3">Complimentary carpet size: <strong>{homeCarpetSize}</strong></p>}
                        {isBedbugPackage && /mattress/i.test(item.label) && <p className="text-xs text-emerald-700 mb-3">Complimentary mattress size: <strong>{bedbugMattressSize}</strong></p>}
                        <div className="flex flex-wrap items-center justify-between gap-3">{!isCustomSpecialPackage && <div><p className="text-xs text-slate-500 mb-1">Quantity</p><QuantityControl value={quantities[item.key] ?? item.quantity} min={item.quantity} onChange={(value) => setQuantities((current) => ({ ...current, [item.key]: value }))} /></div>}<div className={`text-right font-bold ${item.complimentary ? "text-emerald-700" : "text-slate-900"}`}>{item.complimentary ? <><p className="text-xs font-medium text-slate-500 line-through">Normal value: {item.unitPrice > 0 ? `${formatCurrency((quantities[item.key] ?? item.quantity) * item.unitPrice)}` : "Value not yet configured"}</p><p>PACKAGE CHARGE: {formatCurrency(0)} · FREE</p></> : item.unitPrice > 0 ? <div><p className="text-xs font-semibold">PACKAGE PRICE: {formatCurrency((quantities[item.key] ?? item.quantity) * item.unitPrice)}</p>{Number(item.reference_unit_value ?? item.unitPrice) > item.unitPrice && <p className="text-xs text-slate-500 line-through">Normal value: {formatCurrency((quantities[item.key] ?? item.quantity) * Number(item.reference_unit_value))}</p>}</div> : <p>Included in package price</p>}</div></div>
                      </div>
                    </div>
                  </div>
                ))}
                </div>
              </div>
            )}

            {bundle.terms && <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><h3 className="font-bold text-slate-900 mb-2">Package information</h3><p className="text-sm leading-7 text-slate-600 whitespace-pre-line">{bundle.terms}</p></div>}


          </div>

          <aside className="lg:sticky lg:top-28 space-y-4">
            <div className="rounded-3xl bg-[#172b2a] text-white p-6 sm:p-7 shadow-xl">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-200 mb-2">{showLivePrice ? (isComfortPackage || isCompleteHomeRefresh ? "Your indicative package price" : "Starting package price") : "Personalised quotation"}</p>
              {showLivePrice && !hasUnknownPrice ? <p className="text-3xl sm:text-4xl font-extrabold text-amber-200 mb-2">{formatCurrency(displayTotal)}</p> : <p className="text-2xl font-extrabold text-amber-200 mb-2">Request your quote</p>}
              <p className="text-xs text-white/65 leading-5 mb-5">{isComfortPackage ? "Starting price includes 5 sofa seats and one 4×6 mattress. Your amount updates as you customise paid services. Complimentary carpets are always free." : isCompleteHomeRefresh ? "Your price updates with the selected property size and sofa seat count. Carpet cleaning and cockroach fumigation are complimentary." : isBedbugPackage ? "The final treatment price depends on property size and inspection. The final scope depends on property size and inspection. One mattress cleaning is complimentary." : isCockroachPackage ? "The bedsitter starting price is confirmed based on property size. Larger properties are confirmed by our team. House vacuuming is complimentary." : "Our sales team will review your selected services and confirm the final price."}</p>
              <div className="rounded-xl border border-emerald-200/20 bg-emerald-400/10 p-4 mb-5 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-200">Your package value</p>
                <div className="flex justify-between gap-3 text-sm"><span className="text-white/70">Normal value of included services</span><strong>{formatCurrency(normalPackageValue)}</strong></div>
                <div className="flex justify-between gap-3 text-sm"><span className="text-white/70">Your package price</span><strong>{formatCurrency(displayTotal)}</strong></div>
                <div className="flex justify-between gap-3 border-t border-white/15 pt-2"><span className="font-bold text-emerald-200">YOU SAVE</span><strong className="text-lg font-extrabold text-emerald-200">{formatCurrency(packageSavings)}</strong></div>
                {hasUnpricedComplimentary && <p className="text-[11px] leading-5 text-white/60">Some complimentary extras have no separate catalogue value yet, so they are not included in the savings figure.</p>}
              </div>
              <div className="space-y-3 border-t border-white/15 pt-4 mb-5">
                <div className="flex items-center justify-between text-sm"><span className="text-white/70">Paid service types</span><strong>{paidLines.length}</strong></div>
                <div className="flex items-center justify-between text-sm"><span className="text-white/70">Paid quantities</span><strong>{paidLines.reduce((sum: number, line: any) => sum + Number(line.quantity ?? 0), 0)}</strong></div>
                <div className="flex items-center justify-between text-sm"><span className="text-white/70">Free service types</span><strong>{freeLines.length}</strong></div>
                <div className="flex items-center justify-between text-sm"><span className="text-white/70">Free quantities</span><strong>{freeLines.reduce((sum: number, line: any) => sum + Number(line.quantity ?? 0), 0)}</strong></div>
              </div>
              <div className="rounded-xl bg-white/10 p-4 mb-5 space-y-2">
                {paidLines.map((line: any, index: number) => <div key={line.label + index} className="flex justify-between gap-3 text-xs"><span className="text-white/75">{line.label}</span><strong className="text-right">{line.amount ? `${formatCurrency(line.amount)}` : "To quote"}</strong></div>)}
                {freeLines.map((line: any, index: number) => <div key={line.label + index} className="flex justify-between gap-3 text-xs"><span className="text-emerald-200">{line.label} · <span className="line-through text-white/45">{line.amount > 0 ? `${formatCurrency(line.amount)}` : "value to confirm"}</span> · FREE</span><strong className="text-emerald-200">{formatCurrency(0)}</strong></div>)}
              </div>
              <Button asChild className="w-full h-12 bg-emerald-500 hover:bg-emerald-600 text-white font-bold">
                <Link to={buildBookingUrl("quotation")}>Generate detailed quotation</Link>
              </Button>
              <Button asChild variant="outline" className="w-full h-11 border-white/25 bg-white/5 text-white hover:bg-white/10">
                <Link to={buildBookingUrl()}>Continue to Booking</Link>
              </Button>
              <Button asChild variant="outline" className="w-full h-11 border-white/25 bg-white/5 text-white hover:bg-white/10">
                <a href={whatsappLink(whatsappMessage())} target="_blank" rel="noopener noreferrer"><MessageCircle className="w-4 h-4 mr-2" /> Ask on WhatsApp</a>
              </Button>
              <p className="text-[11px] text-center text-white/55 leading-5 mt-3">Your package, required services, selected quantities and complimentary items will carry into the booking form.</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-2"><Gift className="h-4 w-4 text-emerald-600" /> Complimentary services</h3>
              <p className="text-xs text-slate-600 leading-6">Free items are listed separately from paid services and are never added to your indicative total.</p>
              <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-emerald-700"><CheckCircle2 className="h-4 w-4" /> No hidden charge for free add-ons</p>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
};

export default PackageDetail;
