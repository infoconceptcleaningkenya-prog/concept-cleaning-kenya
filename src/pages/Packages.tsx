import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Gift, PackageCheck, RefreshCw } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import PageHead from "@/components/PageHead";
import { supabase } from "@/integrations/supabase/client";

type Offer = {
  id: string;
  title: string;
  description: string | null;
  terms: string | null;
  price_value: number;
  currency: string | null;
  price_mode: string;
  featured: boolean;
  display_order: number;
  starts_at: string | null;
  ends_at: string | null;
};

type PackageItem = {
  id: string;
  offer_id: string;
  service_id: string;
  item_label: string | null;
  size_label: string | null;
  quantity: number;
  individual_price: number | null;
  complimentary: boolean;
  display_order: number;
};

type Service = { id: string; name: string; description: string | null };

const money = (value: number, currency = "KES") =>
  `${currency} ${Number(value || 0).toLocaleString("en-KE", { maximumFractionDigits: 0 })}`;

const Packages = () => {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [items, setItems] = useState<PackageItem[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const { data: offerRows, error: offerError } = await supabase
          .from("booking_engine_value_offers")
          .select("id,title,description,terms,price_value,currency,price_mode,featured,display_order,starts_at,ends_at")
          .eq("offer_type", "package")
          .eq("active", true)
          .order("display_order", { ascending: true })
          .order("title", { ascending: true });
        if (offerError) throw offerError;

        const now = Date.now();
        const activeOffers = ((offerRows ?? []) as Offer[]).filter((offer) => {
          const startsAt = offer.starts_at ? new Date(offer.starts_at).getTime() : null;
          const endsAt = offer.ends_at ? new Date(offer.ends_at).getTime() : null;
          return (startsAt === null || startsAt <= now) && (endsAt === null || endsAt > now);
        });
        const offerIds = activeOffers.map((offer) => offer.id);
        let itemRows: PackageItem[] = [];
        let serviceRows: Service[] = [];

        if (offerIds.length) {
          const { data, error: itemError } = await supabase
            .from("booking_engine_package_items")
            .select("id,offer_id,service_id,item_label,size_label,quantity,individual_price,complimentary,display_order")
            .in("offer_id", offerIds)
            .eq("active", true)
            .order("display_order", { ascending: true });
          if (itemError) throw itemError;
          itemRows = (data ?? []) as PackageItem[];

          const serviceIds = [...new Set(itemRows.map((item) => item.service_id))];
          if (serviceIds.length) {
            const { data: serviceData, error: serviceError } = await supabase
              .from("services")
              .select("id,name,description")
              .in("id", serviceIds);
            if (serviceError) throw serviceError;
            serviceRows = (serviceData ?? []) as Service[];
          }
        }

        if (alive) {
          setOffers(activeOffers);
          setItems(itemRows);
          setServices(serviceRows);
        }
      } catch (err: any) {
        console.error("Unable to load active packages:", err);
        if (alive) setError("We couldn't load the package catalogue right now. Please try again.");
      } finally {
        if (alive) setLoading(false);
      }
    };
    load();
    return () => { alive = false; };
  }, []);

  const serviceById = new Map(services.map((service) => [service.id, service]));

  return (
    <div>
      <PageHead
        title="Cleaning Packages | Concept Cleaning Services Nairobi"
        description="Explore active Concept Cleaning home and business cleaning packages, see what's included and enquire about the right package."
        keywords="cleaning packages Nairobi, home cleaning packages, cleaning service bundles"
        canonical="https://www.conceptcleaningservices.co.ke/packages"
      />

      <section className="section-padding bg-foreground text-background pt-28 sm:pt-36">
        <div className="max-w-7xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl">
            <p className="text-xs uppercase tracking-[0.24em] text-gold mb-4">Curated cleaning solutions</p>
            <h1 className="text-4xl sm:text-5xl font-extrabold mb-5">Our <span className="text-primary">Packages</span></h1>
            <p className="text-background/65 text-lg leading-relaxed">
              Thoughtfully combined services for homes and businesses. Explore our currently available packages and everything included in each one.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="section-padding">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-8">
            <div>
              <p className="text-sm font-semibold text-primary mb-1">Available now</p>
              <h2 className="text-2xl sm:text-3xl font-bold">Active packages</h2>
            </div>
            {!loading && !error && <p className="text-sm text-muted-foreground">{offers.length} {offers.length === 1 ? "package" : "packages"} available</p>}
          </div>

          {loading && (
            <div className="flex items-center justify-center gap-3 py-20 text-muted-foreground">
              <RefreshCw className="w-5 h-5 animate-spin" /> Loading active packages…
            </div>
          )}

          {!loading && error && (
            <div className="rounded-2xl border border-border bg-card p-8 text-center">
              <p className="text-muted-foreground mb-4">{error}</p>
              <Button onClick={() => window.location.reload()} variant="outline">Try again</Button>
            </div>
          )}

          {!loading && !error && offers.length === 0 && (
            <div className="rounded-2xl border border-border bg-card p-10 text-center">
              <PackageCheck className="w-10 h-10 text-primary mx-auto mb-4" />
              <h3 className="text-xl font-bold mb-2">No active packages at the moment</h3>
              <p className="text-muted-foreground">Please check back soon or contact our team for a tailored cleaning solution.</p>
              <Button asChild className="mt-5"><Link to="/contact">Contact us</Link></Button>
            </div>
          )}

          {!loading && !error && offers.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {offers.map((offer, index) => {
                const included = items.filter((item) => item.offer_id === offer.id);
                const message = [
                  "Hello Concept Cleaning Services,",
                  "",
                  "I'd like to enquire about this package:",
                  offer.title,
                  `Package reference: ${offer.id}`,
                  `Price: ${offer.price_mode === "starting_from" ? "Starting from " : ""}${money(offer.price_value, offer.currency || "KES")}`,
                ].join("\n");
                return (
                  <motion.article
                    key={offer.id}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: Math.min(index * 0.05, 0.2) }}
                    className={`relative rounded-2xl border bg-card p-6 sm:p-7 flex flex-col shadow-card hover:shadow-soft transition-shadow ${offer.featured ? "border-gold/70 ring-1 ring-gold/20" : "border-border"}`}
                  >
                    {offer.featured && <span className="absolute -top-3 left-6 rounded-full bg-gold px-3 py-1 text-xs font-bold text-foreground">Featured</span>}
                    <div className="w-12 h-12 rounded-xl bg-accent flex items-center justify-center mb-5">
                      <PackageCheck className="w-6 h-6 text-primary" />
                    </div>
                    <h3 className="text-xl font-bold mb-2">{offer.title}</h3>
                    {offer.description && <p className="text-sm text-muted-foreground leading-relaxed mb-5">{offer.description}</p>}
                    <div className="mb-6">
                      <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">{offer.price_mode === "starting_from" ? "Starting from" : "Package price"}</p>
                      <p className="text-2xl font-bold text-primary">{money(offer.price_value, offer.currency || "KES")}</p>
                    </div>

                    <div className="border-t border-border pt-5 mb-5">
                      <h4 className="text-sm font-semibold mb-3">What's included</h4>
                      {included.length ? (
                        <ul className="space-y-3">
                          {included.map((item) => {
                            const service = serviceById.get(item.service_id);
                            return (
                              <li key={item.id} className="flex items-start gap-2.5 text-sm">
                                {item.complimentary ? <Gift className="w-4 h-4 text-primary shrink-0 mt-0.5" /> : <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />}
                                <span className="min-w-0">
                                  <span className="font-medium">{item.item_label || service?.name || "Included service"}</span>
                                  <span className="block text-muted-foreground">{[item.size_label, Number(item.quantity) > 1 ? `Qty: ${item.quantity}` : null, item.complimentary ? "Complimentary" : null].filter(Boolean).join(" · ")}</span>
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      ) : <p className="text-sm text-muted-foreground">Package inclusions will be confirmed by our team.</p>}
                    </div>

                    {offer.terms && <p className="text-xs text-muted-foreground mb-5">{offer.terms}</p>}
                    <Button asChild className="w-full mt-auto">
                      <a href={`https://wa.me/254796563741?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">
                        Enquire about package <ArrowRight className="w-4 h-4 ml-2" />
                      </a>
                    </Button>
                  </motion.article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default Packages;
