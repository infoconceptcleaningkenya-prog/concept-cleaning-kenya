import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { MessageCircle } from "lucide-react";
import { whatsappLink } from "@/lib/whatsapp";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.4 } }),
};

const formatPrice = (s: any) => {
  if (s.price_type === "custom") return "Get a Quote";
  if (s.price_type === "per_sqm") return `KES ${Number(s.price_value).toLocaleString()}/sqm`;
  if (s.price_type === "range") return `KES ${Number(s.price_value).toLocaleString()} – ${s.price_max ? Number(s.price_max).toLocaleString() : "..."}`;
  return `KES ${Number(s.price_value).toLocaleString()}`;
};

const Pricing = () => {
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from("services").select("*").eq("is_active", true).order("sort_order").then(({ data }) => {
      setServices(data ?? []);
      setLoading(false);
    });
  }, []);

  const grouped = services.reduce<Record<string, any[]>>((acc, s) => {
    (acc[s.category] = acc[s.category] || []).push(s);
    return acc;
  }, {});

  return (
    <div>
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
          {loading && <p className="text-center text-muted-foreground">Loading...</p>}
          {Object.entries(grouped).map(([category, items]) => (
            <div key={category}>
              <h2 className="text-2xl font-bold mb-5">{category}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {items.map((s: any, i: number) => (
                  <motion.div key={s.id} custom={i} initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
                    className="p-5 rounded-2xl bg-card border border-border hover:shadow-md transition-shadow flex flex-col">
                    <h3 className="font-bold text-lg mb-1">{s.name}</h3>
                    <p className="text-muted-foreground text-sm mb-4 flex-1 line-clamp-2">{s.description}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-bold text-primary">{formatPrice(s)}</span>
                      <div className="flex gap-2">
                        <Button asChild size="sm">
                          <Link to={`/booking?service=${encodeURIComponent(s.name)}`}>Book</Link>
                        </Button>
                        <Button asChild size="sm" variant="outline" className="text-[hsl(142,70%,45%)] border-[hsl(142,70%,45%)]">
                          <a href={whatsappLink(`Hello, I'm interested in ${s.name}. What are the options?`)} target="_blank" rel="noopener noreferrer">
                            <MessageCircle className="w-4 h-4" />
                          </a>
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default Pricing;
