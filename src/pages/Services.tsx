import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import PageHead from "@/components/PageHead";

type CategoryCard = {
  id: string;
  name: string;
  description: string | null;
  slug: string;
  count: number;
  image_url: string | null;
};

const slugify = (value: string) => value.trim().toLowerCase()
  .replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const Services = () => {
  const [categories, setCategories] = useState<CategoryCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const db = supabase as any;
        const [{ data: categoryRows, error: categoryError }, { data: serviceRows, error: serviceError }] = await Promise.all([
          db.from("service_categories").select("id,name,description,sort_order,is_active").eq("is_active", true).order("sort_order"),
          db.from("services").select("id,category_id,category,image_url,is_active").eq("is_active", true),
        ]);
        if (categoryError) throw categoryError;
        if (serviceError) throw serviceError;
        const mapped = (categoryRows ?? []).map((category: any) => {
          const related = (serviceRows ?? []).filter((service: any) =>
            service.category_id === category.id || service.category?.trim() === category.name?.trim()
          );
          return {
            id: category.id,
            name: String(category.name ?? "").trim(),
            description: category.description,
            slug: slugify(category.name ?? ""),
            count: related.length,
            image_url: related.find((service: any) => service.image_url)?.image_url ?? null,
          };
        }).filter((category: CategoryCard) => category.name && category.count > 0 && category.name.toLowerCase() !== "package");
        if (active) setCategories(mapped);
      } catch (error) {
        console.error("Could not load service categories:", error);
        if (active) setLoadError("We couldn't load the service categories right now. Please try again shortly or contact us on WhatsApp.");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, []);

  return (
    <div>
      <PageHead
        title="Cleaning Services in Nairobi | Concept Cleaning Services"
        description="Explore Concept Cleaning Services by category. Find professional home, upholstery, carpet, mattress, car interior, deep cleaning and pest control services across Nairobi and surrounding areas."
        keywords="cleaning services Nairobi, cleaning categories Kenya, sofa cleaning, carpet cleaning, mattress cleaning, deep cleaning, fumigation"
        canonical="https://www.conceptcleaningservices.co.ke/services"
      />
      <section className="section-padding bg-foreground text-background pt-24 sm:pt-32">
        <div className="max-w-7xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl">
            <p className="text-primary text-sm font-semibold uppercase tracking-[0.18em] mb-3">Find the right solution</p>
            <h1 className="text-4xl sm:text-5xl font-extrabold mb-4">Explore Our <span className="text-primary">Cleaning Services</span></h1>
            <p className="text-background/65 text-lg leading-relaxed">Browse our services by category and discover the right professional cleaning solution for your home, vehicle or workplace.</p>
          </motion.div>
        </div>
      </section>
      <section className="section-padding">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div><h2 className="text-2xl sm:text-3xl font-bold mb-2">Browse by Category</h2><p className="text-muted-foreground">Choose a category to see available services.</p></div>
            <span className="hidden sm:block text-sm text-muted-foreground">{categories.length} categories</span>
          </div>
          {loading && <p className="text-center text-muted-foreground py-10">Loading cleaning categories...</p>}
          {!loading && loadError && <p role="alert" className="text-center text-muted-foreground py-10">{loadError}</p>}
          {!loading && !loadError && categories.length === 0 && <p className="text-center text-muted-foreground py-10">Our categories are being refreshed. Please contact us for assistance.</p>}
          {!loading && !loadError && categories.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {categories.map((category, index) => (
                <motion.article key={category.id} custom={index} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.05 }} className="group rounded-2xl overflow-hidden border border-border bg-card hover:shadow-xl transition-all">
                  <Link to={`/services/category/${category.slug}`} className="block relative aspect-[16/10] bg-muted overflow-hidden">
                    {category.image_url ? <img src={category.image_url} alt={category.name} loading="lazy" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" /> : <div className="w-full h-full flex items-center justify-center"><Sparkles className="w-12 h-12 text-muted-foreground/40" /></div>}
                    <span className="absolute bottom-3 left-3 rounded-full bg-background/90 text-foreground px-3 py-1 text-xs font-semibold">{category.count} {category.count === 1 ? "service" : "services"}</span>
                  </Link>
                  <div className="p-5">
                    <h3 className="text-xl font-bold mb-2">{category.name}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-2 min-h-10 mb-4">{category.description?.trim() || `Explore our available ${category.name.toLowerCase()} services and request a convenient booking or quotation.`}</p>
                    <Button asChild variant="outline" className="w-full group-hover:border-primary group-hover:text-primary">
                      <Link to={`/services/category/${category.slug}`}>Explore Category <ArrowRight className="w-4 h-4 ml-2" /></Link>
                    </Button>
                  </div>
                </motion.article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default Services;
