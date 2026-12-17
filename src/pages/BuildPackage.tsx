import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Check, Minus, Plus, Search, ShoppingBag, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import PageHead from "@/components/PageHead";
import { fetchWebsiteCatalogue } from "@/lib/website-service-intake";

type Service = Record<string, any> & { id: string | number; name: string };

const money = (value: number) => `KES ${Math.round(value).toLocaleString("en-KE")}`;
const priceLabel = (service: Service) => {
  const type = String(service.pricing_model ?? service.price_type ?? "").toLowerCase();
  const amount = Number(service.base_price ?? service.price_value ?? 0);
  if (type === "custom" || !amount) return "Price confirmed in quotation";
  if (type === "per_sqm") return `${money(amount)} / m²`;
  if (type === "per_unit") return `${money(amount)} / ${service.pricing_unit || "unit"}`;
  if (type === "range" && Number(service.price_max ?? 0) > amount) return `${money(amount)}–${money(Number(service.price_max))}`;
  return `From ${money(amount)}`;
};

const BuildPackage = () => {
  const navigate = useNavigate();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All services");
  const [selected, setSelected] = useState<Record<string, number>>({});

  useEffect(() => {
    let active = true;
    fetchWebsiteCatalogue()
      .then(({ services: rows }) => {
        if (!active) return;
        setServices((rows as Service[]).filter((service) => service.is_active !== false));
      })
      .catch((err) => {
        console.error("Could not load custom package services:", err);
        if (active) setError("We couldn't load the service catalogue. Please try again shortly.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const categories = useMemo(() => {
    const values = Array.from(new Set(services.map((service) => String(service.category ?? "Other services").trim()).filter(Boolean)));
    return ["All services", ...values.sort((a, b) => a.localeCompare(b))];
  }, [services]);

  const visibleServices = useMemo(() => {
    const query = search.trim().toLowerCase();
    return services.filter((service) => {
      const category = String(service.category ?? "Other services").trim();
      const matchesCategory = activeCategory === "All services" || category === activeCategory;
      const matchesSearch = !query || [service.name, service.description, service.category, service.keywords].some((value) => String(value ?? "").toLowerCase().includes(query));
      return matchesCategory && matchesSearch;
    }).sort((a, b) => String(a.category ?? "").localeCompare(String(b.category ?? "")) || a.name.localeCompare(b.name));
  }, [services, activeCategory, search]);

  const selectedServices = useMemo(() => services.filter((service) => Number(selected[String(service.id)] ?? 0) > 0), [services, selected]);
  const selectedCount = selectedServices.reduce((sum, service) => sum + Number(selected[String(service.id)]), 0);

  const setQuantity = (serviceId: string, quantity: number) => {
    setSelected((current) => {
      const next = { ...current };
      if (quantity <= 0) delete next[serviceId];
      else next[serviceId] = Math.min(99, quantity);
      return next;
    });
  };

  const continueToQuote = () => {
    const params = new URLSearchParams();
    params.set("customPackage", "1");
    selectedServices.forEach((service) => params.append("customItem", `${service.id}:${selected[String(service.id)]}`));
    navigate(`/quote?${params.toString()}`);
  };

  return (
    <div>
      <PageHead
        title="Build Your Own Cleaning Package in Nairobi | Concept Cleaning Services"
        description="Create a custom cleaning package by combining any services from Concept Cleaning Services. Choose services and quantities, then request one itemised quotation."
        keywords="build your own cleaning package Nairobi, custom cleaning package Kenya, combine cleaning services"
        canonical="https://www.conceptcleaningservices.co.ke/build-package"
      />
      <section className="section-padding bg-foreground text-background pt-28 sm:pt-36">
        <div className="mx-auto max-w-7xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-gold">Made around your needs</p>
          <h1 className="mb-5 max-w-3xl text-4xl font-extrabold sm:text-5xl">Build Your Own <span className="text-primary">Package</span></h1>
          <p className="max-w-2xl text-lg leading-relaxed text-white/75">Bring any of our cleaning and pest-control services together in one customised package. Choose what you need, set quantities and request one quotation.</p>
          <div className="mt-7 flex flex-wrap gap-3 text-sm text-white/80">
            <span className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-gold" /> Combine any services</span>
            <span className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-gold" /> Choose quantities</span>
            <span className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-gold" /> One itemised quotation</span>
          </div>
        </div>
      </section>

      <section className="section-padding">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0">
            <div className="mb-6">
              <h2 className="text-2xl font-bold">Choose your services</h2>
              <p className="mt-2 text-sm text-muted-foreground">There are no preset combinations. Select any active service from the catalogue.</p>
            </div>
            <div className="relative mb-5">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search for a service..." className="h-12 rounded-xl pl-11" aria-label="Search services" />
            </div>
            <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
              {categories.map((category) => (
                <button key={category} type="button" onClick={() => setActiveCategory(category)} className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${activeCategory === category ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:border-primary"}`}>
                  {category}
                </button>
              ))}
            </div>
            {loading && <p className="py-12 text-center text-muted-foreground">Loading available services…</p>}
            {error && <p role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">{error}</p>}
            {!loading && !error && visibleServices.length === 0 && <div className="rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground">No services match your search. Try another term or category.</div>}
            {!loading && !error && visibleServices.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2">
                {visibleServices.map((service) => {
                  const id = String(service.id);
                  const quantity = Number(selected[id] ?? 0);
                  return (
                    <article key={id} className={`rounded-2xl border p-4 transition-all ${quantity > 0 ? "border-primary bg-primary/5 shadow-sm" : "border-border bg-card"}`}>
                      <div className="flex items-start gap-3">
                        <button type="button" aria-label={quantity ? `Remove ${service.name}` : `Add ${service.name}`} aria-pressed={quantity > 0} onClick={() => setQuantity(id, quantity ? 0 : 1)} className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${quantity > 0 ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background"}`}>
                          {quantity > 0 && <Check className="h-4 w-4" />}
                        </button>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold leading-snug">{service.name}</h3>
                          <p className="mt-1 text-xs text-muted-foreground">{String(service.category ?? "Other services")}</p>
                          <p className="mt-2 text-sm font-medium text-primary">{priceLabel(service)}</p>
                          {service.description && <p className="mt-2 line-clamp-2 text-xs leading-5 text-muted-foreground">{service.description}</p>}
                        </div>
                      </div>
                      {quantity > 0 && (
                        <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3">
                          <span className="text-xs font-medium text-muted-foreground">Quantity</span>
                          <div className="inline-flex items-center gap-3">
                            <button type="button" aria-label={`Decrease ${service.name} quantity`} onClick={() => setQuantity(id, quantity - 1)} className="flex h-8 w-8 items-center justify-center rounded-full border border-border"><Minus className="h-3.5 w-3.5" /></button>
                            <span className="min-w-5 text-center text-sm font-bold tabular-nums">{quantity}</span>
                            <button type="button" aria-label={`Increase ${service.name} quantity`} onClick={() => setQuantity(id, quantity + 1)} disabled={quantity >= 99} className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-40"><Plus className="h-3.5 w-3.5" /></button>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-2xl border border-gold/30 bg-card p-5 shadow-lg sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-gold"><ShoppingBag className="h-5 w-5" /></div>
                <div><h2 className="font-bold">Your custom package</h2><p className="text-xs text-muted-foreground">{selectedCount} item{selectedCount === 1 ? "" : "s"} selected</p></div>
              </div>
              {selectedServices.length === 0 ? (
                <div className="py-8 text-center"><Sparkles className="mx-auto mb-3 h-7 w-7 text-gold" /><p className="text-sm text-muted-foreground">Start by selecting any service from the catalogue.</p></div>
              ) : (
                <ul className="mt-5 max-h-72 space-y-3 overflow-y-auto border-y border-border py-4">
                  {selectedServices.map((service) => <li key={String(service.id)} className="flex justify-between gap-3 text-sm"><span className="min-w-0">{service.name}<span className="block text-xs text-muted-foreground">Qty {selected[String(service.id)]}</span></span><button type="button" onClick={() => setQuantity(String(service.id), 0)} className="shrink-0 text-xs font-semibold text-primary underline">Remove</button></li>)}
                </ul>
              )}
              <Button className="mt-5 h-12 w-full rounded-full" disabled={selectedServices.length === 0 || loading || Boolean(error)} onClick={continueToQuote}>Continue to quotation <ArrowRight className="ml-2 h-4 w-4" /></Button>
              <p className="mt-3 text-center text-xs leading-5 text-muted-foreground">Your selections will be itemised in one quotation. Final pricing is confirmed by our team where assessment is required.</p>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
};

export default BuildPackage;
