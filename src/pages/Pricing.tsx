import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { MessageCircle } from "lucide-react";
import { whatsappLink } from "@/lib/whatsapp";
import { useDiscount } from "@/hooks/useDiscount";
import PageHead from "@/components/PageHead";
import PackageCard from "@/components/PackageCard";

const Pricing = () => {
  const [services, setServices] = useState<any[]>([]);
  const [packages, setPackages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { discount, applyDiscount } = useDiscount();

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const [serviceResult, packageResult] = await Promise.all([
        supabase.from("services")
          .select("id,name,description,category,slug,price_value:base_price,price_type:pricing_model,pricing_unit")
          .eq("is_active", true).order("category").order("name"),
        supabase.from("booking_engine_value_offers")
          .select("id,title,description,price_mode,price_value,currency,display_order,starts_at,ends_at,booking_engine_package_items(item_label,size_label,quantity,complimentary,display_order)")
          .eq("offer_type", "package").eq("active", true).order("display_order"),
      ]);
      if (cancelled) return;
      if (serviceResult.error) {
        console.error("Pricing services query failed:", serviceResult.error);
        setError("We couldn't load pricing right now. Please try again shortly.");
      } else setServices(serviceResult.data ?? []);
      if (packageResult.error) console.error("Pricing packages query failed:", packageResult.error);
      else {
        const now = Date.now();
        setPackages((packageResult.data ?? []).filter((offer: any) =>
          (!offer.starts_at || new Date(offer.starts_at).getTime() <= now) &&
          (!offer.ends_at || new Date(offer.ends_at).getTime() > now)
        ));
      }
      setLoading(false);
    };
    load();
    return () => { cancelled = true; };
  }, []);

  const formatPrice = (service: any) => {
    const value = Number(service.price_value ?? 0);
    if (["custom", "quote"].includes(service.price_type)) return "Get a Quote";
    if (service.price_type === "per_sqm" || service.price_type === "per_unit")
      return `KES ${applyDiscount(value).toLocaleString()}/${service.pricing_unit || "unit"}`;
    return value > 0 ? `From KES ${applyDiscount(value).toLocaleString()}` : "Get a Quote";
  };

  const grouped = services.reduce<Record<string, any[]>>((acc, service) => {
    (acc[service.category || "Other"] = acc[service.category || "Other"] || []).push(service);
    return acc;
  }, {});

  return (
    <div>
      <PageHead title="Cleaning Prices in Nairobi | Packages & Rates"
        description="Transparent pricing for professional cleaning services in Nairobi. View our packages and individual service rates."
        keywords="cleaning prices Nairobi, cleaning packages Kenya"
        canonical="https://concept-cleaning-kenya.lovable.app/pricing" />
      <section className="section-padding bg-foreground text-background pt-24 sm:pt-32">
        <div className="max-w-7xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl">
            <h1 className="text-4xl sm:text-5xl font-extrabold mb-4">Our <span className="text-primary">Pricing</span></h1>
            <p className="text-background/60 text-lg">Transparent pricing for all our services.</p>
          </motion.div>
        </div>
      </section>
      <section className="section-padding">
        <div className="max-w-5xl mx-auto space-y-10">
          {discount > 0 && <div className="bg-primary/10 border border-primary/20 rounded-xl p-4 text-center"><p className="text-primary font-bold text-lg">{discount}% OFF eligible services</p></div>}
          {loading && <p className="text-center text-muted-foreground">Loading catalogue...</p>}
          {error && <p role="alert" className="text-center text-destructive">{error}</p>}
          {packages.length > 0 && <div>
            <h2 className="text-2xl font-bold mb-2">Combo Packages</h2>
            <p className="text-muted-foreground text-sm mb-5">Curated combinations of services for your home and property</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {packages.map((pkg) => <PackageCard key={pkg.id} service={{
                id: pkg.id, name: pkg.title, description: pkg.description,
                price_value: pkg.price_value, price_type: pkg.price_mode,
                includedServices: (pkg.booking_engine_package_items ?? []).sort((a: any, b: any) => a.display_order - b.display_order)
              }} discount={discount} applyDiscount={applyDiscount} />)}
            </div>
          </div>}
          {Object.entries(grouped).map(([category, items]) => <div key={category}>
            <h2 className="text-2xl font-bold mb-5">{category}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {items.map((service: any, i: number) => <motion.div key={service.id} custom={i}
                initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.05 }}
                className="p-5 rounded-2xl bg-card border border-border hover:shadow-md transition-shadow flex flex-col">
                <h3 className="font-bold text-lg mb-1">{service.name}</h3>
                <p className="text-muted-foreground text-sm mb-4 flex-1 line-clamp-2">{service.description}</p>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-lg font-bold text-primary">{formatPrice(service)}</span>
                  <div className="flex gap-2">
                    <Button asChild size="sm"><Link to={`/booking?service=${encodeURIComponent(service.name)}`}>Book</Link></Button>
                    <Button asChild size="sm" variant="outline" className="text-[hsl(142,70%,45%)] border-[hsl(142,70%,45%)]">
                      <a href={whatsappLink(`Hello, I'm interested in ${service.name}. What are the options?`)} target="_blank" rel="noopener noreferrer"><MessageCircle className="w-4 h-4" /></a>
                    </Button>
                  </div>
                </div>
              </motion.div>)}
            </div>
          </div>)}
          {!loading && !error && services.length === 0 && packages.length === 0 && <p className="text-center text-muted-foreground">No catalogue items are available at the moment.</p>}
        </div>
      </section>
    </div>
  );
};

export default Pricing;
