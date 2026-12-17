import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { ArrowRight, FileText, MessageCircle } from "lucide-react";
import { whatsappLink } from "@/lib/whatsapp";
import { Helmet } from "react-helmet-async";
import { useCurrency } from "@/contexts/CurrencyContext";

const slugify = (value: string) => value.trim().toLowerCase()
  .replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const fitMetaText = (value: string, maxLength: number) => {
  const normalized = value.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLength) return normalized;
  const shortened = normalized.slice(0, maxLength - 1);
  const lastSpace = shortened.lastIndexOf(" ");
  const safeEnd = lastSpace >= maxLength * 0.72 ? lastSpace : maxLength - 1;
  return `${shortened.slice(0, safeEnd).trimEnd()}…`;
};

const isSiteAssessmentRequired = (s: any) =>
  /pricing after site visit|site assessment/i.test(String(s.description ?? "")) ||
  (s.pricing_model === "fixed" && Number(s.base_price ?? 0) <= 0);

const formatPrice = (s: any, formatCurrency: (amount: number) => string) => {
  const model = s.pricing_model ?? s.price_type;
  const amount = Number(s.base_price ?? s.price_value ?? 0);
  const maximum = Number(s.price_max ?? s.max_price ?? 0);
  if (isSiteAssessmentRequired(s)) return "Price confirmed after site assessment";
  if (model === "custom" || amount <= 0) return "Request a Quote";
  if (model === "per_sqm") return `${formatCurrency(amount)} / sqm`;
  if (model === "per_unit") return `${formatCurrency(amount)} / ${s.pricing_unit || "unit"}`;
  if (model === "range" && maximum > amount) return `${formatCurrency(amount)} – ${formatCurrency(maximum)}`;
  if (model === "variation") return `From ${formatCurrency(amount)}`;
  return formatCurrency(amount);
};

const categoryGuidance = (category: string) => {
  const value = category.toLowerCase();
  if (value.includes("commercial")) return { heading: "Commercial cleaning planned around your premises", text: "Office and commercial cleaning requirements vary with floor area, occupancy, washrooms, floor finishes and cleaning frequency. For services marked for a site visit, the team confirms the scope and price after assessing the premises." };
  if (value.includes("deep")) return { heading: "A detailed clean for the property you occupy", text: "Deep-cleaning requirements depend on the property layout, number of rooms, bathrooms, kitchen condition and the level of build-up. Share the property type and priority areas when requesting a quotation so the team can confirm the right scope." };
  if (value.includes("sofa") || value.includes("upholstery") || value.includes("mattress")) return { heading: "Care for upholstered furniture and sleeping surfaces", text: "Upholstery and mattress cleaning is selected by item type, size and quantity. Tell us the number of seats or mattress dimensions, the fabric or material where known, and any stains or areas of concern so we can confirm the service details." };
  if (value.includes("carpet") || value.includes("rug")) return { heading: "Carpet and rug cleaning for your space", text: "The appropriate cleaning arrangement depends on carpet dimensions, material and whether the item can be collected or needs on-site attention. Share the carpet size and location when requesting a quote; collection and delivery availability should be confirmed for your area." };
  if (value.includes("fumigation") || value.includes("pest")) return { heading: "Targeted pest management for homes and workplaces", text: "The treatment plan depends on the pest involved, the size and use of the property, and the areas affected. Our team confirms preparation instructions, treatment method and any access or re-entry guidance before the appointment." };
  return { heading: "Service details and quotation", text: "The final scope depends on the item or property, its condition and the quantity involved. Share these details with our team so we can confirm availability, the appropriate service and the quotation before scheduling." };
};

const ServiceDetail = () => {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const { formatCurrency } = useCurrency();
  const [service, setService] = useState<any | null>(null);
  const [relatedWork, setRelatedWork] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      let { data } = await supabase.from("services").select("*").eq("slug", slug).eq("is_active", true).maybeSingle();
      if (!data) {
        const { data: inactive } = await supabase.from("services").select("category").eq("slug", slug).eq("is_active", false).maybeSingle();
        if (inactive?.category) navigate(`/services/category/${slugify(inactive.category)}`, { replace: true });
      }
      if (!data && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(slug)) {
        const legacy = await supabase.from("services").select("*").eq("id", slug).eq("is_active", true).maybeSingle();
        data = legacy.data;
        if (data?.slug) navigate(`/services/${data.slug}`, { replace: true });
      }
      setService(data);
      if (data) {
        const { data: work } = await supabase
          .from("portfolio_posts")
          .select("*")
          .eq("category", data.category)
          .order("created_at", { ascending: false })
          .limit(4);
        setRelatedWork(work ?? []);
      }
      setLoading(false);
    };
    load();
  }, [slug]);

  if (loading) {
    const fallbackName = slug.split("-").filter(Boolean).map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
    const fallbackTitle = `${fallbackName} in Nairobi | Concept Cleaning Services`;
    const fallbackDescription = `Explore ${fallbackName.toLowerCase()} from Concept Cleaning Services in Nairobi. Confirm the service scope, availability and quotation with our team.`;
    const fallbackGuidance = slug === "3-seater-sofa"
      ? { heading: "Before booking a 3-seater sofa clean", text: "Check that the 3-seater listing matches the size of your sofa. Share the upholstery material if known, whether the cushions are removable, and any stains or areas that need extra attention. These details help the team confirm suitability and agree on the scope before the appointment." }
      : slug === "mattress-cleaning-5x6"
        ? { heading: "Preparing for 5×6 mattress cleaning", text: "This listing is intended for a 5×6 mattress. If your mattress has different dimensions, use the custom-size option or contact the team before booking. Share the number of mattresses, whether one or both sides need attention, and any stains or condition concerns." }
        : slug === "office-cleaning-medium" || slug === "office-cleaning-small"
          ? { heading: "Planning office cleaning", text: "Office cleaning requirements depend on floor area, layout, workstations, washrooms, shared spaces and the cleaning frequency you need. Share the approximate size of the premises, the areas to be included and whether you need a one-off visit or a recurring schedule. The team confirms the scope and price after a site assessment." }
          : null;
    return (
      <>
        <Helmet>
          <title>{fitMetaText(fallbackTitle, 60)}</title>
          <meta name="description" content={fitMetaText(fallbackDescription, 160)} />
          <link rel="canonical" href={`https://www.conceptcleaningservices.co.ke/services/${slug}`} />
        </Helmet>
        <section className="section-padding bg-foreground text-background pt-24 sm:pt-32">
          <div className="max-w-7xl mx-auto">
            <p className="text-primary text-sm font-medium mb-2">Concept Cleaning Services · Nairobi</p>
            <h1 className="text-4xl sm:text-5xl font-extrabold mb-4">{fallbackName}</h1>
            <p className="text-white/90 text-lg leading-relaxed max-w-2xl">{fallbackDescription}</p>
          </div>
        </section>
        {fallbackGuidance && (
          <section className="section-padding">
            <div className="max-w-5xl mx-auto rounded-2xl border border-border bg-card p-6 sm:p-8">
              <h2 className="text-xl sm:text-2xl font-bold mb-3">{fallbackGuidance.heading}</h2>
              <p className="text-muted-foreground leading-relaxed">{fallbackGuidance.text}</p>
            </div>
          </section>
        )}
      </>
    );
  }
  if (!service) return <div className="min-h-screen flex items-center justify-center"><p>Service not found.</p></div>;

  const specificGuidance = slug === "3-seater-sofa"
    ? {
        heading: "Before booking a 3-seater sofa clean",
        text: "Check that the 3-seater listing matches the size of your sofa. When requesting a quotation, share the upholstery material if known, whether the cushions are removable, and any stains or areas that need extra attention. These details help the team confirm whether the selected service is suitable and agree on the scope before the appointment."
      }
    : slug === "mattress-cleaning-5x6"
      ? {
          heading: "Preparing for 5×6 mattress cleaning",
          text: "This listing is intended for a 5×6 mattress. If your mattress has different dimensions, use the custom-size option or contact the team before booking. Let us know how many mattresses need attention, whether one or both sides require cleaning, and any stains or condition concerns so the service scope can be confirmed in advance."
        }
      : slug === "office-cleaning-medium"
        ? {
            heading: "Planning medium office cleaning",
            text: "A medium workplace can have different layouts and cleaning needs. Share the approximate floor area, number of work areas, washrooms, kitchen or shared spaces, and whether you need a one-off visit or a recurring schedule. This service is confirmed after a site assessment so the team can agree on the premises, frequency and scope before confirming the price."
          }
        : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    "name": service.name,
    "description": service.description,
    "provider": {
      "@type": "LocalBusiness",
      "name": "Concept Cleaning Services",
      "telephone": "+254796563741",
      "areaServed": ["Nairobi", "Kiambu", "Kajiado", "Machakos"],
    },
    ...( !isSiteAssessmentRequired(service) && service.pricing_model !== "custom" && Number(service.base_price ?? service.price_value ?? 0) > 0 ? {
      "offers": { "@type": "Offer", "priceCurrency": "KES", "price": Number(service.base_price ?? service.price_value) },
    } : {}),
  };

  return (
    <>
      <Helmet>
        <title>{fitMetaText(service.meta_title || `${service.name} | Concept Cleaning Services`, 60)}</title>
        <meta name="description" content={fitMetaText(service.meta_description || `Book ${service.name.toLowerCase()} in Nairobi with Concept Cleaning Services. ${service.description || "Request a tailored quotation for your property or item."}`, 160)} />
        {service.keywords && <meta name="keywords" content={service.keywords} />}
        <meta property="og:title" content={fitMetaText(service.meta_title || service.name, 60)} />
        <meta property="og:description" content={(service.meta_description || service.description || `Professional ${service.name.toLowerCase()} in Nairobi. Request a quotation from Concept Cleaning Services.`).slice(0, 200)} />
        <link rel="canonical" href={`https://www.conceptcleaningservices.co.ke/services/${service.slug}`} />
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      </Helmet>

      <div data-prerender-ready="true">
        <section className="section-padding bg-foreground text-background pt-24 sm:pt-32">
          <div className="max-w-7xl mx-auto">
            <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl">
              <p className="text-primary text-sm font-medium mb-2">{service.category}</p>
              <h1 className="text-4xl sm:text-5xl font-extrabold mb-4">{service.name}</h1>
              <p className="text-3xl font-bold text-primary mb-4">{formatPrice(service, formatCurrency)}</p>
              <p className="text-white/90 text-lg leading-relaxed mb-8">{service.description}</p>
              <div className="flex flex-col sm:flex-row gap-3">
                <Button asChild size="lg">
                  <Link to={`/booking?service=${encodeURIComponent(service.name)}`}>
                    Book This Service <ArrowRight className="w-4 h-4 ml-2" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="border-gold/60 text-white hover:bg-white/10">
                  <Link to={`/quote?serviceId=${encodeURIComponent(service.id)}&service=${encodeURIComponent(service.name)}`}>
                    <FileText className="w-4 h-4 mr-2" /> Generate Quote
                  </Link>
                </Button>
                <Button asChild size="lg" className="bg-[hsl(142,70%,45%)] hover:bg-[hsl(142,70%,40%)] text-primary-foreground">
                  <a href={whatsappLink(`Hello, I'm interested in ${service.name}. Can I get a quote?`)} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="w-4 h-4 mr-2" /> Get Quote on WhatsApp
                  </a>
                </Button>
              </div>
            </motion.div>
          </div>
        </section>

        <section className="section-padding">
          <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-10">
            <div>
              <p className="text-primary text-sm font-semibold uppercase tracking-wider mb-2">About this service</p>
              <h2 className="text-2xl sm:text-3xl font-bold mb-4">{categoryGuidance(String(service.category ?? "")).heading}</h2>
              <p className="text-muted-foreground leading-relaxed mb-4">{categoryGuidance(String(service.category ?? "")).text}</p>
              {service.description && <p className="text-muted-foreground leading-relaxed">{service.description}</p>}
            </div>
            <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
              <h2 className="text-xl font-bold mb-4">Planning your service</h2>
              <ol className="space-y-3 text-sm text-muted-foreground list-decimal pl-5">
                <li>Choose the service and share the property, item size or quantity.</li>
                <li>Our team confirms the service scope, availability and any site-assessment needs.</li>
                <li>Review the quotation and agree on a suitable appointment.</li>
              </ol>
              <p className="text-sm text-muted-foreground mt-5">We serve Nairobi and selected locations in Kiambu, Kajiado and Machakos. Confirm availability for your exact location when requesting a quote.</p>
              {isSiteAssessmentRequired(service) && <p className="text-sm font-medium text-primary mt-4">This service is priced after a site assessment; no fixed price is confirmed here.</p>}
            </div>
          </div>
          {specificGuidance && (
            <div className="max-w-5xl mx-auto mt-10 rounded-2xl border border-border bg-card p-6 sm:p-8">
              <h2 className="text-xl sm:text-2xl font-bold mb-3">{specificGuidance.heading}</h2>
              <p className="text-muted-foreground leading-relaxed">{specificGuidance.text}</p>
            </div>
          )}
        </section>

        {relatedWork.length > 0 && (
          <section className="section-padding">
            <div className="max-w-7xl mx-auto">
              <h2 className="text-2xl font-bold mb-6">Our {service.name} Work</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {relatedWork.map((item) => (
                  <div key={item.id} className="rounded-2xl overflow-hidden bg-card border border-border">
                    <div className="grid grid-cols-2 h-48">
                      <div className="relative">
                        {item.before_image_url ? <img src={item.before_image_url} alt="Before" className="w-full h-full object-cover" /> : <div className="w-full h-full bg-muted flex items-center justify-center text-xs text-muted-foreground">Before</div>}
                        <span className="absolute bottom-2 left-2 text-xs font-medium bg-foreground/80 text-background px-2 py-0.5 rounded">Before</span>
                      </div>
                      <div className="relative">
                        {item.after_image_url ? <img src={item.after_image_url} alt="After" className="w-full h-full object-cover" /> : <div className="w-full h-full bg-muted flex items-center justify-center text-xs text-muted-foreground">After</div>}
                        <span className="absolute bottom-2 left-2 text-xs font-medium bg-primary text-primary-foreground px-2 py-0.5 rounded">After</span>
                      </div>
                    </div>
                    <div className="p-4">
                      <h3 className="font-semibold text-sm">{item.title}</h3>
                      <p className="text-muted-foreground text-xs line-clamp-1">{item.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="section-padding bg-muted/50">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-3xl font-bold mb-4">Ready to Book?</h2>
            <p className="text-muted-foreground mb-6">Get professional {service.name.toLowerCase()} services today.</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button asChild size="lg">
                <Link to={`/booking?service=${encodeURIComponent(service.name)}`}>Book Now</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to={`/quote?serviceId=${encodeURIComponent(service.id)}&service=${encodeURIComponent(service.name)}`}>
                  <FileText className="w-4 h-4 mr-2" /> Generate Quote
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/pricing">View All Pricing</Link>
              </Button>
            </div>
          </div>
        </section>
      </div>
    </>
  );
};

export default ServiceDetail;
