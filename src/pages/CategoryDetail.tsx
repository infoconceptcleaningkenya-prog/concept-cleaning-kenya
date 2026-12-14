import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import PageHead from "@/components/PageHead";

const slugify = (value: string) => value.trim().toLowerCase()
  .replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const categoryCoverImage = (name: string) => {
  const value = name.trim().toLowerCase();
  if (/fumig|pest|cockroach|bedbug|termite/.test(value)) return "https://fumigacionpanama.com/wp-content/uploads/2025/08/fumigaciones-panama-control-de-plagas-panama.jpg";
  if (/mattress/.test(value)) return "https://dolunayyikama.com/assets/service_yatak.png";
  if (/sofa|upholstery/.test(value)) return "https://efe-temizlik.com.tr/uploads/1775815905868-be54o9.png";
  if (/carpet|rug/.test(value)) return "https://images.leadconnectorhq.com/image/f_webp/q_80/r_1200/u_https%3A/assets.cdn.filesafe.space/CjrJD2ErR1xIovjCzjTs/media/69af2ec4248bef4d680b3a98.jpg";
  if (/car interior|vehicle|car cleaning/.test(value)) return "https://www.gtaworks.com/services/shampoo.jpg";
  if (/post.?construction|move.?in/.test(value)) return "https://www.freshcarecleaning.com/img/construction_cleanup.png";
  if (/cabro|paving|wall|algae|outdoor/.test(value)) return "https://www.binx.ca/images/optimized/pressure-patio-stones.png";
  if (/office|commercial/.test(value)) return "https://images.unsplash.com/photo-1781637590564-01c65dbf2039?auto=format&fit=crop&fm=webp&w=900&q=65";
  return "https://images.unsplash.com/photo-1758272421516-9593de0fb5bf?auto=format&fit=crop&fm=webp&w=900&q=65";
};
const serviceCardImage = (service: any, categoryName: string) => {
  const value = `${service.name ?? ""} ${categoryName}`.toLowerCase();
  if (/fumig|pest|cockroach|bedbug|termite/.test(value)) return "https://fumigacionpanama.com/wp-content/uploads/2025/08/fumigaciones-panama-control-de-plagas-panama.jpg";
  if (/mattress/.test(value)) return "https://dolunayyikama.com/assets/service_yatak.png";
  if (/sofa|upholstery|curtain/.test(value)) return "https://efe-temizlik.com.tr/uploads/1775815905868-be54o9.png";
  if (/carpet|rug/.test(value)) return "https://images.leadconnectorhq.com/image/f_webp/q_80/r_1200/u_https%3A/assets.cdn.filesafe.space/CjrJD2ErR1xIovjCzjTs/media/69af2ec4248bef4d680b3a98.jpg";
  if (/car interior|vehicle/.test(value)) return "https://www.gtaworks.com/services/shampoo.jpg";
  if (/post.?construction|move.?in/.test(value)) return "https://www.freshcarecleaning.com/img/construction_cleanup.png";
  if (/cabro|paving|wall|algae/.test(value)) return "https://www.binx.ca/images/optimized/pressure-patio-stones.png";
  if (/office|commercial/.test(value)) return "https://images.unsplash.com/photo-1781637590564-01c65dbf2039?auto=format&fit=crop&fm=webp&w=900&q=65";
  return "https://images.unsplash.com/photo-1758272421516-9593de0fb5bf?auto=format&fit=crop&fm=webp&w=900&q=65";
};

const formatPrice = (service: any) => {
  const model = service.pricing_model ?? service.price_type;
  const amount = Number(service.base_price ?? service.price_value ?? 0);
  if (model === "custom") return "Request a Quote";
  if (!amount) return "Request a Quote";
  if (model === "per_sqm") return `KES ${amount.toLocaleString()} / sqm`;
  if (model === "per_unit") return `KES ${amount.toLocaleString()} / ${service.pricing_unit || "unit"}`;
  if (model === "range") {
    const maximum = Number(service.price_max ?? service.max_price ?? 0);
    return maximum > amount
      ? `KES ${amount.toLocaleString()} – ${maximum.toLocaleString()}`
      : `From KES ${amount.toLocaleString()}`;
  }
  if (model === "variation") return `From KES ${amount.toLocaleString()}`;
  return `KES ${amount.toLocaleString()}`;
};

const CategoryDetail = () => {
  const { slug = "" } = useParams();
  const [category, setCategory] = useState<any | null>(null);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const db = supabase as any;
        const [{ data: categories, error: categoryError }, { data: allServices, error: servicesError }] = await Promise.all([
          db.from("service_categories").select("id,name,description,sort_order,is_active,image_key").eq("is_active", true).order("sort_order"),
          db.from("services").select("*").eq("is_active", true).order("name"),
        ]);
        if (categoryError) throw categoryError;
        if (servicesError) throw servicesError;
        const match = (categories ?? []).find((item: any) => slugify(item.name ?? "") === slug);
        if (!active) return;
        setCategory(match ?? null);
        setServices(match ? (allServices ?? []).filter((service: any) =>
          service.category_id === match.id || service.category?.trim() === match.name?.trim()
        ) : []);
      } catch (err) {
        console.error("Could not load category page:", err);
        if (active) setError("We couldn't load this service category right now. Please try again shortly.");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [slug]);

  const pageTitle = category?.name ? `${category.name} in Nairobi | Concept Cleaning Services` : "Cleaning Services | Concept Cleaning Services";
  const pageDescription = category?.description?.trim() ||
    `Explore professional ${category?.name?.toLowerCase() || "cleaning"} services from Concept Cleaning Services across Nairobi and surrounding areas. View available services and request a booking or quotation.`;
  const coverImage = useMemo(() => category ? categoryCoverImage(category.name) : undefined, [category]);

  if (loading) return <div className="min-h-[60vh] flex items-center justify-center"><p className="text-muted-foreground">Loading services...</p></div>;
  if (error) return <div className="section-padding text-center"><p className="text-muted-foreground">{error}</p><Button asChild className="mt-5"><Link to="/services">Back to all services</Link></Button></div>;
  if (!category) return <div className="section-padding text-center"><h1 className="text-2xl font-bold mb-3">Category not found</h1><p className="text-muted-foreground mb-5">This category may no longer be available.</p><Button asChild><Link to="/services">Browse all services</Link></Button></div>;

  const canonical = `https://www.conceptcleaningservices.co.ke/services/category/${slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: category.name,
    description: pageDescription,
    itemListElement: services.map((service, index) => ({
      "@type": "ListItem", position: index + 1,
      item: { "@type": "Service", name: service.name, url: `https://www.conceptcleaningservices.co.ke/services/${service.slug}` },
    })),
  };

  return (
    <div>
      <PageHead title={pageTitle} description={pageDescription} canonical={canonical} keywords={`${category.name}, cleaning services Nairobi, professional cleaning Kenya`} />
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      <section className="relative section-padding bg-foreground text-background pt-24 sm:pt-32 overflow-hidden">
        {coverImage && <img src={coverImage} alt="" className="absolute inset-0 w-full h-full object-cover opacity-20" />}
        <div className="absolute inset-0 bg-gradient-to-r from-foreground via-foreground/95 to-foreground/70" />
        <div className="relative max-w-7xl mx-auto">
          <Link to="/services" className="inline-flex items-center gap-2 text-sm text-background/65 hover:text-primary mb-7"><ArrowLeft className="w-4 h-4" /> All cleaning categories</Link>
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl">
            <p className="text-primary text-sm font-semibold uppercase tracking-[0.18em] mb-3">Concept Cleaning Services</p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold mb-5">{category.name.trim()}</h1>
            <p className="text-background/70 text-lg leading-relaxed max-w-2xl">{pageDescription}</p>
            <div className="flex flex-wrap gap-3 mt-8">
              <Button asChild size="lg"><Link to={services.length ? `/booking?service=${encodeURIComponent(services[0].name)}` : "/booking"}>Book a Service <ArrowRight className="w-4 h-4 ml-2" /></Link></Button>
              <Button asChild size="lg" variant="outline" className="border-background/30 text-background hover:bg-background/10"><Link to="/quote">Request a Quotation</Link></Button>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="section-padding">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-8">
            <div><p className="text-primary text-sm font-semibold uppercase tracking-wider mb-2">Explore the category</p><h2 className="text-2xl sm:text-3xl font-bold">Available {category.name.trim()} Services</h2></div>
            <p className="text-sm text-muted-foreground">{services.length} {services.length === 1 ? "service" : "services"} available</p>
          </div>
          {services.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-8 text-center"><p className="text-muted-foreground">There are currently no active services in this category. Please contact our team for assistance.</p></div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {services.map((service, index) => (
                <motion.article key={service.id} custom={index} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.04 }} className="rounded-2xl overflow-hidden bg-card border border-border hover:shadow-lg transition-shadow flex flex-col">
                  <Link to={`/services/${service.slug || service.id}`} className="block aspect-[16/10] bg-muted overflow-hidden">
                    <img src={serviceCardImage(service, category.name)} alt={`${service.name} professional cleaning in progress`} loading="lazy" decoding="async" className="w-full h-full object-cover transition-transform duration-500 hover:scale-105" />
                  </Link>
                  <div className="p-5 flex flex-col flex-1">
                    <h3 className="font-bold text-lg mb-2">{service.name}</h3>
                    <p className="text-muted-foreground text-sm mb-5 line-clamp-3 flex-1">{service.description || "Professional cleaning by Concept Cleaning Services."}</p>
                    <div className="flex items-center justify-between gap-3 mt-auto">
                      <span className="text-sm font-semibold text-primary">{formatPrice(service)}</span>
                      <div className="flex gap-2">
                        <Button asChild size="sm" variant="outline"><Link to={`/services/${service.slug || service.id}`}>Details</Link></Button>
                        <Button asChild size="sm"><Link to={`/booking?service=${encodeURIComponent(service.name)}`}>Book</Link></Button>
                      </div>
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          )}
        </div>
      </section>
      <section className="section-padding bg-muted/40"><div className="max-w-3xl mx-auto text-center"><h2 className="text-3xl font-bold mb-3">Need help choosing?</h2><p className="text-muted-foreground mb-6">Tell us what needs cleaning and our team will help you choose the right service.</p><div className="flex flex-wrap justify-center gap-3"><Button asChild><Link to="/booking">Start a Booking</Link></Button><Button asChild variant="outline"><Link to="/contact">Talk to Our Team</Link></Button></div></div></section>
    </div>
  );
};

export default CategoryDetail;
