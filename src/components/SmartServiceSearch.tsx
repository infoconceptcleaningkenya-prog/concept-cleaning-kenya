import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Loader2, Package, Search, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useCurrency } from "@/contexts/CurrencyContext";

type ServiceResult = {
  id: string;
  name: string;
  description?: string | null;
  short_description?: string | null;
  category?: string | null;
  slug?: string | null;
  base_price?: number | string | null;
  price_max?: number | string | null;
  pricing_model?: string | null;
  pricing_unit?: string | null;
};

type PackageResult = {
  id: string;
  offer_key?: string | null;
  title: string;
  description?: string | null;
  terms?: string | null;
  price_mode?: string | null;
  price_value?: number | string | null;
  solution_category?: string | null;
  tier?: string | null;
};

const suggestions = ["Sofa cleaning", "Deep cleaning", "Fumigation", "Mattress cleaning"];

const slugForPackage = (item: PackageResult) =>
  String(item.offer_key ?? item.title).trim().toLowerCase()
    .replace(/_/g, "-").replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");

const servicePrice = (service: ServiceResult, formatCurrency: (amount: number) => string) => {
  const price = Number(service.base_price ?? 0);
  if (!price) return "Request a quote";
  const model = service.pricing_model ?? "";
  if (model === "per_unit" || model === "per_sqm") {
    return `${formatCurrency(price)} / ${service.pricing_unit || (model === "per_sqm" ? "sqm" : "unit")}`;
  }
  if (model === "custom") return "Request a quote";
  return `From ${formatCurrency(price)}`;
};

const packagePrice = (item: PackageResult, formatCurrency: (amount: number) => string) => {
  const price = Number(item.price_value ?? 0);
  if (!price) return "Request a quote";
  const prefix = item.price_mode === "starting_from" ? "From " : "";
  return `${prefix}${formatCurrency(price)}`;
};

const SmartServiceSearch = () => {
  const { formatCurrency } = useCurrency();
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [services, setServices] = useState<ServiceResult[]>([]);
  const [packages, setPackages] = useState<PackageResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const query = term.trim().replace(/[(),]/g, " ").replace(/[\\%_]/g, "").trim();
    if (!open || query.length < 2) {
      setServices([]);
      setPackages([]);
      setSearched(false);
      setError("");
      setLoading(false);
      return;
    }

    let active = true;
    const timeout = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      const pattern = `%${query}%`;

      try {
        const [serviceResponse, packageResponse] = await Promise.all([
          (supabase as any)
            .from("services")
            .select("id,name,description,short_description,category,slug,base_price,price_max,pricing_model,pricing_unit")
            .eq("is_active", true)
            .or([
              `name.ilike.${pattern}`,
              `description.ilike.${pattern}`,
              `short_description.ilike.${pattern}`,
              `category.ilike.${pattern}`,
              `keywords.ilike.${pattern}`,
            ].join(","))
            .order("name")
            .limit(6),
          (supabase as any)
            .from("booking_engine_value_offers")
            .select("id,offer_key,title,description,terms,price_mode,price_value,solution_category,tier")
            .eq("active", true)
            .or([
              `title.ilike.${pattern}`,
              `description.ilike.${pattern}`,
              `terms.ilike.${pattern}`,
              `solution_category.ilike.${pattern}`,
              `tier.ilike.${pattern}`,
            ].join(","))
            .order("display_order")
            .limit(6),
        ]);

        if (serviceResponse.error) throw serviceResponse.error;
        if (packageResponse.error) throw packageResponse.error;
        if (!active) return;
        setServices(serviceResponse.data ?? []);
        setPackages(packageResponse.data ?? []);
        setSearched(true);
      } catch (searchError) {
        console.error("Smart service search failed:", searchError);
        if (active) {
          setServices([]);
          setPackages([]);
          setError("We couldn't search the catalogue just now. Please try again.");
          setSearched(true);
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 280);

    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [term, open]);

  const closeSearch = () => {
    setOpen(false);
    setTerm("");
  };

  return (
    <>
      <Button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search cleaning services"
        className="fixed bottom-24 right-6 z-40 h-14 rounded-full px-4 shadow-xl ring-4 ring-gold/15"
      >
        <Search className="h-5 w-5 sm:mr-2" />
        <span className="hidden sm:inline">Find a service</span>
      </Button>

      <Dialog open={open} onOpenChange={(next) => next ? setOpen(true) : closeSearch()}>
        <DialogContent className="max-h-[85dvh] max-w-2xl overflow-y-auto rounded-2xl p-0">
          <div className="border-b border-border px-5 pb-5 pt-6 sm:px-7">
            <DialogHeader className="text-left">
              <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <Sparkles className="h-5 w-5" />
              </div>
              <DialogTitle className="font-display text-2xl sm:text-3xl">What can we help you clean?</DialogTitle>
              <DialogDescription className="text-sm leading-6">
                Describe what you need. We’ll search our services and curated packages and recommend the closest matches.
              </DialogDescription>
            </DialogHeader>

            <div className="relative mt-5">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
              <Input
                autoFocus
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                placeholder="e.g. sofa and mattress cleaning..."
                aria-label="Describe the cleaning service you need"
                className="h-14 rounded-xl pl-12 pr-12 text-base"
              />
              {term && (
                <button type="button" onClick={() => setTerm("")} aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-2 text-muted-foreground hover:bg-muted">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {!term.trim() && (
              <div className="mt-4 flex flex-wrap gap-2">
                {suggestions.map((suggestion) => (
                  <button key={suggestion} type="button" onClick={() => setTerm(suggestion)}
                    className="rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-gold hover:bg-accent hover:text-accent-foreground">
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-5 px-5 py-5 sm:px-7">
            {term.trim().length === 1 && (
              <p className="text-sm text-muted-foreground">Type at least 2 characters to search our catalogue.</p>
            )}
            {loading && (
              <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Searching Concept’s catalogue...
              </div>
            )}
            {error && <p role="alert" className="rounded-xl bg-destructive/10 p-4 text-sm text-destructive">{error}</p>}

            {!loading && searched && !error && packages.length === 0 && services.length === 0 && (
              <div className="py-7 text-center">
                <Search className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
                <h3 className="font-semibold">No exact match yet</h3>
                <p className="mt-1 text-sm text-muted-foreground">Try another phrase, or tell our team what you need.</p>
                <Button asChild variant="outline" className="mt-4">
                  <Link to={`/quote?service=${encodeURIComponent(term.trim())}`} onClick={closeSearch}>Request a tailored quote <ArrowRight className="ml-2 h-4 w-4" /></Link>
                </Button>
              </div>
            )}

            {packages.length > 0 && (
              <section>
                <div className="mb-3 flex items-center gap-2">
                  <Package className="h-4 w-4 text-gold-dark" />
                  <h3 className="text-sm font-bold uppercase tracking-wider">Recommended packages</h3>
                  <span className="rounded-full bg-accent px-2 py-0.5 text-xs text-accent-foreground">{packages.length}</span>
                </div>
                <div className="space-y-3">
                  {packages.map((item) => (
                    <div key={item.id} className="rounded-xl border border-gold/40 bg-accent/30 p-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <p className="font-semibold leading-snug">{item.title}</p>
                          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.description || item.solution_category || "A curated Concept cleaning package."}</p>
                          <p className="mt-2 text-sm font-bold text-primary">{packagePrice(item, formatCurrency)}</p>
                        </div>
                        <Button asChild size="sm" className="shrink-0">
                          <Link to={`/packages/${slugForPackage(item)}`} onClick={closeSearch}>See package <ArrowRight className="ml-1 h-4 w-4" /></Link>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {services.length > 0 && (
              <section>
                <div className="mb-3 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-gold-dark" />
                  <h3 className="text-sm font-bold uppercase tracking-wider">Matching services</h3>
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{services.length}</span>
                </div>
                <div className="divide-y divide-border rounded-xl border border-border">
                  {services.map((service) => (
                    <div key={service.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="font-semibold">{service.name}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{service.category || "Cleaning service"}</p>
                        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{service.short_description || service.description || "Professional service from Concept Cleaning Services."}</p>
                        <p className="mt-2 text-sm font-bold text-primary">{servicePrice(service, formatCurrency)}</p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <Button asChild size="sm" variant="outline">
                          <Link to={`/services/${service.slug || service.id}`} onClick={closeSearch}>Details</Link>
                        </Button>
                        <Button asChild size="sm">
                          <Link to={`/booking?service=${encodeURIComponent(service.name)}`} onClick={closeSearch}>Book</Link>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
            {!loading && !searched && term.trim().length === 0 && (
              <p className="text-center text-xs text-muted-foreground">Search is connected to the live Concept services and package catalogue.</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default SmartServiceSearch;
