import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, CheckCircle2, FileText, Gift, Loader2, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import PageHead from "@/components/PageHead";
import { useAuth } from "@/hooks/useAuth";
import { fetchWebsiteCatalogue } from "@/lib/website-service-intake";
import { getRewardTier } from "@/lib/rewards";
import { whatsappLink } from "@/lib/whatsapp";

const money = (value: unknown) => Number(value ?? 0).toLocaleString("en-KE");
const packageSlug = (bundle: any) => String(bundle.offer_key ?? bundle.title).trim().toLowerCase()
  .replace(/_/g, "-").replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");

const PackageDetail = () => {
  const { id = "" } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [bundle, setBundle] = useState<any | null>(null);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchWebsiteCatalogue()
      .then(({ bundles, services: catalogueServices }) => {
        if (!active) return;
        const selected = bundles.find((item: any) => packageSlug(item) === id || String(item.id) === id);
        setBundle(selected ?? null);
        if (selected && packageSlug(selected) !== id) navigate(`/packages/${packageSlug(selected)}`, { replace: true });
        setServices(catalogueServices ?? []);
        if (!selected) setError("This package could not be found. Please return to the packages page.");
      })
      .catch((err) => {
        console.error("Could not load package details:", err);
        if (active) setError("We couldn't load this package right now. Please try again shortly.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  const included = useMemo(() => {
    if (!bundle) return [];
    return (bundle.items ?? []).map((item: any, index: number) => {
      const serviceId = item.service_id ?? item.serviceId ?? item.service?.id ?? null;
      const label = item.item_label || item.service_name || item.service?.name || "Included service";
      const match = services.find((service: any) =>
        (serviceId && String(service.id) === String(serviceId)) ||
        String(service.name ?? "").trim().toLowerCase() === String(label).trim().toLowerCase()
      );
      return {
        key: String(item.id ?? serviceId ?? index),
        label,
        quantity: Math.max(1, Number(item.quantity ?? 1)),
        size: item.size_label ?? item.size ?? null,
        description: match?.description || item.description || "",
        category: match?.category || item.category || "",
        image: match?.image_url || null,
        serviceId: match?.id ?? serviceId,
        complimentary: Boolean(item.is_complimentary ?? item.complimentary ?? item.is_free ?? item.free) || /\b(complimentary|free)\b/i.test(String(label)),
      };
    });
  }, [bundle, services]);

  const bookingPath = useMemo(() => {
    const params = new URLSearchParams();
    const serviceIds = [...new Set(included.map((item: any) => item.serviceId).filter(Boolean).map(String))];
    serviceIds.forEach((serviceId) => {
      params.append("serviceId", serviceId);
      const includedService = included.find((item: any) => String(item.serviceId) === serviceId);
      if (includedService) params.append("serviceQty", `${serviceId}:${includedService.quantity}`);
    });
    if (serviceIds.length === 0) {
      [...new Set(included.map((item: any) => item.label).filter(Boolean))].forEach((name) => params.append("service", name));
    }
    params.set("package", bundle?.id ?? id);
    return `/booking?${params.toString()}`;
  }, [included, bundle, id]);

  useEffect(() => {
    if (user && searchParams.get("quote") === "1" && !loading && bundle) {
      navigate(bookingPath, { replace: true });
    }
  }, [user, searchParams, loading, bundle, bookingPath, navigate]);

  const generateQuotation = () => {
    if (user) {
      navigate(bookingPath);
      return;
    }
    const returnPath = `/packages/${encodeURIComponent(packageSlug(bundle))}?quote=1`;
    navigate(`/auth?next=${encodeURIComponent(returnPath)}`);
  };

  const reward = bundle ? getRewardTier(Number(bundle.price_value ?? 0)) : null;
  const priceLabel = bundle?.price_mode === "starting_from" ? "Starting from" : "Package price";
  const waMessage = bundle
    ? `Hello Concept Cleaning Services, I'm interested in the ${bundle.title} package. Please assist me with availability and a quotation.`
    : "Hello Concept Cleaning Services, I would like to enquire about your packages.";

  if (loading) return <div className="min-h-[60vh] flex items-center justify-center gap-3"><Loader2 className="w-5 h-5 animate-spin" /> Loading package details...</div>;
  if (error || !bundle) return <div className="min-h-[60vh] max-w-3xl mx-auto px-4 py-20 text-center"><p className="text-muted-foreground mb-5">{error || "Package not found."}</p><Button asChild><Link to="/packages">Back to Packages</Link></Button></div>;

  return (
    <div>
      <PageHead title={`${bundle.title} | Concept Cleaning Packages`} description={bundle.description || `Explore services included in the ${bundle.title} package from Concept Cleaning Services.`} canonical={`https://www.conceptcleaningservices.co.ke/packages/${packageSlug(bundle)}`} />
      <section className="section-padding bg-foreground text-background pt-24 sm:pt-32">
        <div className="max-w-7xl mx-auto">
          <Link to="/packages" className="inline-flex items-center gap-2 text-sm text-background/70 hover:text-background mb-6"><ArrowLeft className="w-4 h-4" /> All packages</Link>
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl">
            <p className="text-gold-light text-sm sm:text-base font-bold uppercase tracking-[0.18em] mb-4">Concept Signature Package</p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-tight text-white mb-5">{bundle.title}</h1>
            <p className="max-w-2xl text-white/90 text-lg sm:text-xl leading-8">{bundle.description || "A curated combination of professional cleaning services."}</p>
          </motion.div>
        </div>
      </section>
      <section className="px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-8 lg:gap-10 items-start">
          <div className="space-y-7">
            <div className="mb-2"><h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">Services included in this package</h2><p className="text-base sm:text-lg text-slate-700 leading-7">Review each service, its quantity and details before requesting your quotation or booking.</p></div>
            {included.length === 0 ? (
              <div className="rounded-2xl border border-border bg-white p-6 sm:p-7 text-slate-700 text-base leading-7 shadow-sm">The package contents are being updated. Contact our team and we will confirm the inclusions with you.</div>
            ) : (
              <div className="space-y-3">
                {included.map((item: any, index: number) => (
                  <div key={item.key} className={`rounded-2xl border p-5 sm:p-6 flex flex-col sm:flex-row gap-4 sm:gap-5 shadow-sm ${item.complimentary ? "border-red-300 bg-red-50" : "border-slate-200 bg-white"}`}>
                    <div className="flex items-center gap-3 sm:items-start">
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${item.complimentary ? "bg-red-600" : "bg-primary"}`}>{index + 1}</span>
                      {item.image ? <img src={item.image} alt={item.label} className="w-full h-44 sm:w-24 sm:h-24 rounded-xl object-cover shrink-0" /> : <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-slate-100 flex items-center justify-center shrink-0"><CheckCircle2 className="w-7 h-7 text-primary" /></div>}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1"><h3 className={`text-lg sm:text-xl font-bold leading-snug ${item.complimentary ? "text-red-700" : "text-slate-900"}`}>{item.label}</h3>{item.complimentary && <span className="text-xs rounded-full bg-red-600 text-white font-bold px-2.5 py-1 uppercase tracking-wide">Complimentary</span>}{item.quantity > 1 && <span className="text-xs rounded-full bg-primary/10 text-primary px-2 py-1">Qty {item.quantity}</span>}{item.size && <span className="text-xs rounded-full bg-muted px-2 py-1">{item.size}</span>}</div>
                      {item.category && <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-600 mb-2">{item.category}</p>}
                      {item.description && <p className="text-base text-slate-700 leading-7">{item.description}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {bundle.terms && <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6"><h3 className="text-lg font-bold text-slate-900 mb-3">Package terms</h3><p className="text-base text-slate-700 leading-7 whitespace-pre-line">{bundle.terms}</p></div>}
            {reward && <div className="rounded-2xl border-2 border-red-200 bg-red-50 p-5 sm:p-6"><h3 className="text-lg sm:text-xl font-extrabold uppercase tracking-wide text-red-700 flex items-center gap-2 mb-4"><Gift className="w-5 h-5 text-red-700" /> Free complimentary rewards</h3><ul className="space-y-2">{reward.items.map((item: string) => <li key={item} className="flex items-start gap-3 text-base font-semibold text-red-700 leading-7"><CheckCircle2 className="w-5 h-5 shrink-0 text-red-600 mt-1" />{item}</li>)}</ul></div>}
          </div>
          <aside className="lg:sticky lg:top-28 rounded-3xl bg-primary text-white p-6 sm:p-7 shadow-xl">
            <p className="text-sm font-bold uppercase tracking-widest text-amber-200 mb-3">{priceLabel}</p>
            <p className="font-display text-3xl sm:text-4xl font-bold text-amber-200 mb-5">KES {money(bundle.price_value)}</p>
            <p className="text-base text-white/90 leading-7 mb-7">Request a formal quotation from our team or proceed directly to booking. We will review the service details before confirming your final quotation.</p>
            <Button className="w-full bg-gold text-primary hover:bg-gold/90 mb-3" onClick={generateQuotation}><FileText className="w-4 h-4 mr-2" /> Request Official Quotation</Button>
            <Button asChild variant="outline" className="w-full border-white/40 text-primary-foreground hover:bg-white/10 mb-3"><Link to={bookingPath}>Book This Package <ArrowRight className="w-4 h-4 ml-2" /></Link></Button>
            <Button asChild variant="ghost" className="w-full text-primary-foreground hover:bg-white/10"><a href={whatsappLink(waMessage)} target="_blank" rel="noopener noreferrer"><MessageCircle className="w-4 h-4 mr-2" /> Ask us on WhatsApp</a></Button>
            {!user && <p className="text-sm text-white/85 leading-6 mt-5 text-center">Sign in or create an account to prepare your quotation. You will return to this package automatically.</p>}
          </aside>
        </div>
      </section>
    </div>
  );
};

export default PackageDetail;
