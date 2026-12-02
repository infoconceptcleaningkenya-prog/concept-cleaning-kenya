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
        const selected = bundles.find((item: any) => String(item.id) === id);
        setBundle(selected ?? null);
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
    params.set("package", id);
    return `/booking?${params.toString()}`;
  }, [included, id]);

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
    const returnPath = `/packages/${encodeURIComponent(id)}?quote=1`;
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
      <PageHead title={`${bundle.title} | Concept Cleaning Packages`} description={bundle.description || `Explore services included in the ${bundle.title} package from Concept Cleaning Services.`} canonical={`https://www.conceptcleaningservices.co.ke/packages/${id}`} />
      <section className="section-padding bg-foreground text-background pt-24 sm:pt-32">
        <div className="max-w-7xl mx-auto">
          <Link to="/packages" className="inline-flex items-center gap-2 text-sm text-background/70 hover:text-background mb-6"><ArrowLeft className="w-4 h-4" /> All packages</Link>
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl">
            <p className="text-primary text-sm font-semibold uppercase tracking-widest mb-3">Concept Signature Package</p>
            <h1 className="text-4xl sm:text-5xl font-extrabold mb-4">{bundle.title}</h1>
            <p className="text-background/70 text-lg leading-relaxed">{bundle.description || "A curated combination of professional cleaning services."}</p>
          </motion.div>
        </div>
      </section>
      <section className="section-padding">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-8 items-start">
          <div className="space-y-6">
            <div><h2 className="text-2xl font-bold mb-2">Services included in this package</h2><p className="text-muted-foreground">Review every service included before requesting your quotation or booking.</p></div>
            {included.length === 0 ? (
              <div className="rounded-2xl border border-border bg-card p-6 text-muted-foreground">The package contents are being updated. Contact our team and we will confirm the inclusions with you.</div>
            ) : (
              <div className="space-y-3">
                {included.map((item: any) => (
                  <div key={item.key} className="rounded-2xl border border-border bg-card p-5 flex gap-4">
                    {item.image ? <img src={item.image} alt={item.label} className="w-20 h-20 rounded-xl object-cover shrink-0" /> : <div className="w-20 h-20 rounded-xl bg-muted flex items-center justify-center shrink-0"><CheckCircle2 className="w-7 h-7 text-primary" /></div>}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1"><h3 className="font-semibold">{item.label}</h3>{item.quantity > 1 && <span className="text-xs rounded-full bg-primary/10 text-primary px-2 py-1">Qty {item.quantity}</span>}{item.size && <span className="text-xs rounded-full bg-muted px-2 py-1">{item.size}</span>}</div>
                      {item.category && <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">{item.category}</p>}
                      {item.description && <p className="text-sm text-muted-foreground leading-relaxed">{item.description}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {reward && <div className="rounded-2xl border border-gold/40 bg-cream p-5"><h3 className="font-semibold flex items-center gap-2 mb-3"><Gift className="w-5 h-5 text-primary" /> Complimentary rewards</h3><ul className="space-y-2">{reward.items.map((item: string) => <li key={item} className="flex items-center gap-2 text-sm"><CheckCircle2 className="w-4 h-4 text-primary" />{item}</li>)}</ul></div>}
            {bundle.terms && <div className="rounded-2xl bg-muted/40 p-5"><h3 className="font-semibold mb-2">Package terms</h3><p className="text-sm text-muted-foreground whitespace-pre-line">{bundle.terms}</p></div>}
          </div>
          <aside className="lg:sticky lg:top-28 rounded-3xl bg-primary text-primary-foreground p-6 shadow-xl">
            <p className="text-xs uppercase tracking-widest text-gold/80 mb-2">{priceLabel}</p>
            <p className="font-display text-3xl font-bold text-gold mb-5">KES {money(bundle.price_value)}</p>
            <p className="text-sm text-primary-foreground/75 mb-6">Request a formal quotation from our team or proceed directly to booking. We will review the service details before confirming your final quotation.</p>
            <Button className="w-full bg-gold text-primary hover:bg-gold/90 mb-3" onClick={generateQuotation}><FileText className="w-4 h-4 mr-2" /> Request Official Quotation</Button>
            <Button asChild variant="outline" className="w-full border-white/40 text-primary-foreground hover:bg-white/10 mb-3"><Link to={bookingPath}>Book This Package <ArrowRight className="w-4 h-4 ml-2" /></Link></Button>
            <Button asChild variant="ghost" className="w-full text-primary-foreground hover:bg-white/10"><a href={whatsappLink(waMessage)} target="_blank" rel="noopener noreferrer"><MessageCircle className="w-4 h-4 mr-2" /> Ask us on WhatsApp</a></Button>
            {!user && <p className="text-xs text-primary-foreground/60 mt-4 text-center">Sign in or create an account to prepare your quotation. You will return to this package automatically.</p>}
          </aside>
        </div>
      </section>
    </div>
  );
};

export default PackageDetail;
