import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Gift, Sparkles, ArrowRight, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import PageHead from "@/components/PageHead";
import PackageCard from "@/components/PackageCard";
import { useDiscount } from "@/hooks/useDiscount";
import { fetchWebsiteCatalogue } from "@/lib/website-service-intake";
import { getPackageValueSummary } from "@/lib/package-value";

type Offer = {
  id: string;
  name: string;
  description: string;
  price_value: number;
  price_mode: string;
};

const slugFor = (bundle: any) =>
  String(bundle.offer_key ?? bundle.title).trim().toLowerCase()
    .replace(/_/g, "-").replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");

const Offers = () => {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const { discount, applyDiscount } = useDiscount();

  useEffect(() => {
    let active = true;
    fetchWebsiteCatalogue()
      .then(({ bundles }) => {
        if (!active) return;
        const rows = (bundles ?? []).map((bundle: any) => {
          const includedItems = (bundle.items ?? []).map((item: any) => {
            const label = item.item_label || item.service_name || item.service?.name || "Service";
            const size = item.size_label ? ` (${item.size_label})` : "";
            const quantity = Number(item.quantity ?? 1);
            const relationship = String(item.relationship ?? item.service_relationship ?? "").toLowerCase();
            const isFree = relationship === "included" ||
              Boolean(item.is_complimentary ?? item.complimentary ?? item.is_free ?? item.free);
            return `${isFree ? "Complimentary: " : ""}${quantity > 1 ? `${quantity} × ` : ""}${label}${size}`;
          });
          const valueSummary = getPackageValueSummary(bundle);
          return {
            id: slugFor(bundle),
            name: bundle.title,
            description: [bundle.description, includedItems.length ? `Includes ${includedItems.join(", ")}` : ""]
              .filter(Boolean).join("\n"),
            price_value: Number(bundle.price_value ?? 0),
            price_mode: bundle.price_mode,
            normal_value: valueSummary.normalValue,
            savings_value: valueSummary.savings,
            has_unpriced_complimentary: valueSummary.hasUnpricedComplimentary,
          };
        });
        setOffers(rows);
        setLoadError("");
      })
      .catch((error) => {
        console.error("Could not load offers:", error);
        if (active) setLoadError("We couldn't load current offers. Please try again shortly or contact our team on WhatsApp.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <div className="bg-background">
      <PageHead
        title="Cleaning Offers in Nairobi | Concept Cleaning Services"
        description="Explore current Concept Cleaning offers and curated service bundles. See what's included, complimentary extras and package details."
        keywords="cleaning offers Nairobi, cleaning deals Kenya, home cleaning bundles"
        canonical="https://www.conceptcleaningservices.co.ke/offers"
      />

      <section className="relative overflow-hidden bg-foreground text-background pt-28 pb-14 sm:pt-36 sm:pb-20">
        <div className="absolute inset-0 pointer-events-none opacity-25 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-amber-300 via-transparent to-transparent" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-white/5 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-gold">
              <Sparkles className="h-4 w-4" /> Curated value offers
            </p>
            <h1 className="mt-6 text-4xl font-extrabold leading-tight sm:text-6xl">
              More care. <span className="text-gold">More included.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-8 text-background/70 sm:text-lg">
              Discover considered combinations of professional cleaning services, with selected complimentary extras included in qualifying offers.
            </p>
            <div className="mt-7 flex flex-wrap gap-3 text-sm text-background/75">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2"><Gift className="h-4 w-4 text-gold" /> Complimentary extras clearly shown</span>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2"><ShieldCheck className="h-4 w-4 text-gold" /> Prices from the live catalogue</span>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="section-padding">
        <div className="mx-auto max-w-6xl">
          {discount > 0 && (
            <div className="mb-7 rounded-xl border border-primary/20 bg-primary/10 p-4 text-center">
              <p className="text-lg font-bold text-primary">Eligible offers may qualify for {discount}% off.</p>
            </div>
          )}
          <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Current selection</p>
              <h2 className="mt-2 text-2xl font-bold sm:text-3xl">Explore our offers</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
                Open an offer to review its full service breakdown, adjust eligible quantities and request your booking.
              </p>
            </div>
            <Link to="/packages" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
              Browse all packages <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading && <p className="py-12 text-center text-muted-foreground">Loading current offers…</p>}
          {!loading && loadError && <p role="alert" className="py-12 text-center text-muted-foreground">{loadError}</p>}
          {!loading && !loadError && offers.length === 0 && (
            <div className="rounded-2xl border border-border bg-card px-6 py-14 text-center">
              <Gift className="mx-auto mb-4 h-8 w-8 text-primary" />
              <h3 className="text-xl font-bold">New offers are being prepared</h3>
              <p className="mt-2 text-sm text-muted-foreground">Please check back soon or browse our available packages.</p>
              <Link to="/packages" className="mt-5 inline-flex font-semibold text-primary hover:underline">View packages</Link>
            </div>
          )}
          {!loading && !loadError && offers.length > 0 && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {offers.map((offer, index) => (
                <motion.div key={offer.id} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: Math.min(index * 0.04, 0.2) }}>
                  <PackageCard service={offer} discount={discount} applyDiscount={applyDiscount} />
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default Offers;
