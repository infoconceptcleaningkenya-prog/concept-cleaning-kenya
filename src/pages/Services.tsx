import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import PageHead from "@/components/PageHead";

type CategoryCard = {
  id: string;
  name: string;
  description: string | null;
  slug: string;
  count: number;
  image_url: string;
  searchText: string;
};

const slugify = (value: string) => value.trim().toLowerCase()
  .replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Each live service category receives a relevant editorial photograph.
// This deliberately takes precedence over legacy service image_url values,
// which may be missing, generic, or inconsistent across services.
const categoryImage = (name: string) => {
  const value = name.toLowerCase();
  // Match specialist services first; never use generic home imagery for them.
  const photos: Array<[RegExp, string]> = [
    [/fumig|pest control|cockroach|bedbug|termite|rodent/, "https://fumigacionpanama.com/wp-content/uploads/2025/08/fumigaciones-panama-control-de-plagas-panama.jpg"],
    [/mattress/, "https://getcarpetcleaningorlando.com/clientuploads/blogs/2026/Dan_Dan_the_Carpet_Man-mattress_cleaning.png"],
    [/sofa|upholstery|curtain|fabric/, "photo-1555041469-a586c61ea9bc"],
    [/carpet|rug/, "photo-1600210492486-724fe5c67fb0"],
    [/car interior|car cleaning|vehicle|auto/, "photo-1503376780353-7e6692767b70"],
    [/deep clean|spring clean/, "photo-1600607687939-ce8a6c25118c"],
    [/kitchen/, "photo-1556911220-e15b29be8c8f"],
    [/bathroom|toilet/, "photo-1620626011761-996317b8d101"],
    [/office|commercial|workplace/, "photo-1497366754035-f200968a6e72"],
    [/cabro|paving|outdoor|compound|wall|algae|pressure wash/, "photo-1600585154340-be6161a56a0c"],
    [/home|house|residential|regular clean|family/, "photo-1600607687920-4e2a09cf159d"],
  ];
  const match = photos.find(([pattern]) => pattern.test(value));
  const selected = match?.[1] ?? "photo-1600607687939-ce8a6c25118c";
  return selected.startsWith("http")
    ? selected
    : `https://images.unsplash.com/${selected}?auto=format&fit=crop&fm=webp&w=720&q=42`;
};

const Services = () => {
  const [categories, setCategories] = useState<CategoryCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const db = supabase as any;
        const [{ data: categoryRows, error: categoryError }, { data: serviceRows, error: serviceError }] = await Promise.all([
          db.from("service_categories").select("id,name,description,sort_order,is_active").eq("is_active", true).order("sort_order"),
          db.from("services").select("id,name,description,keywords,category_id,category,is_active").eq("is_active", true),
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
            image_url: categoryImage(String(category.name ?? "")),
            searchText: [category.name, category.description, ...related.flatMap((service: any) => [service.name, service.description, service.keywords])].filter(Boolean).join(" ").toLowerCase(),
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

  const normalizedSearch = search.trim().toLowerCase();
  const visibleCategories = normalizedSearch
    ? categories.filter((category) => category.searchText.includes(normalizedSearch))
    : categories;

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
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div><h2 className="text-2xl sm:text-3xl font-bold mb-2">Browse by Category</h2><p className="text-muted-foreground">Choose a category to see available services.</p></div>
            <span className="text-sm text-muted-foreground">{visibleCategories.length} of {categories.length} categories</span>
          </div>
          <div className="relative max-w-2xl mb-8">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground pointer-events-none" />
            <Input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search categories or services (e.g. sofa, mattress, fumigation)..."
              aria-label="Search cleaning categories and services"
              className="h-14 pl-12 pr-12 rounded-xl bg-background"
            />
            {search && (
              <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-2 text-muted-foreground hover:text-foreground hover:bg-muted">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          {loading && <p className="text-center text-muted-foreground py-10">Loading cleaning categories...</p>}
          {!loading && loadError && <p role="alert" className="text-center text-muted-foreground py-10">{loadError}</p>}
          {!loading && !loadError && categories.length === 0 && <p className="text-center text-muted-foreground py-10">Our categories are being refreshed. Please contact us for assistance.</p>}
          {!loading && !loadError && categories.length > 0 && visibleCategories.length === 0 && (
            <div className="rounded-2xl border border-dashed border-border px-6 py-12 text-center">
              <Search className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
              <h3 className="font-semibold mb-1">No matching categories found</h3>
              <p className="text-sm text-muted-foreground mb-4">Try another service name or category, or clear your search.</p>
              <Button variant="outline" onClick={() => setSearch("")}>Clear Search</Button>
            </div>
          )}
          {!loading && !loadError && visibleCategories.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleCategories.map((category, index) => (
                <motion.article key={category.id} custom={index} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.05 }} className="group rounded-2xl overflow-hidden border border-border bg-card hover:shadow-xl transition-all">
                  <Link to={`/services/category/${category.slug}`} className="block relative aspect-[16/10] bg-muted overflow-hidden">
                    <img src={category.image_url} alt={`${category.name} professional cleaning service`} loading="lazy" decoding="async" width="720" height="450" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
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
