import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import PageHead from "@/components/PageHead";
import PackageCard from "@/components/PackageCard";
import { useDiscount } from "@/hooks/useDiscount";
import { fetchWebsiteCatalogue } from "@/lib/website-service-intake";
import { getPackageValueSummary } from "@/lib/package-value";

type WebsitePackage = {
  id: string;
  name: string;
  description: string;
  price_value: number;
  price_mode: string;
};

const Packages = () => {
  const [packages, setPackages] = useState<WebsitePackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const { discount, applyDiscount } = useDiscount();

  useEffect(() => {
    let active = true;

    fetchWebsiteCatalogue()
      .then(({ bundles }) => {
        if (!active) return;
        const rows = bundles.map((bundle: any) => {
          const includedItems = (bundle.items ?? []).map((item: any) => {
            const label = item.item_label || item.service_name || "Service";
            const size = item.size_label ? ` (${item.size_label})` : "";
            const quantity = Number(item.quantity ?? 1);
            return `${quantity > 1 ? `${quantity} × ` : ""}${label}${size}`;
          });
          const description = [
            bundle.description,
            bundle.terms ? `Terms: ${bundle.terms}` : "",
            includedItems.length ? `Includes: ${includedItems.join(", ")}` : "",
          ].filter(Boolean).join("\n");

          const packageSlug = String(bundle.offer_key ?? bundle.title).trim().toLowerCase()
            .replace(/_/g, "-").replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");

          const valueSummary = getPackageValueSummary(bundle);
          return {
            id: packageSlug,
            offerId: bundle.id,
            name: bundle.title,
            description,
            price_value: Number(bundle.price_value ?? 0),
            price_mode: bundle.price_mode,
            normal_value: valueSummary.normalValue,
            savings_value: valueSummary.savings,
            has_unpriced_complimentary: valueSummary.hasUnpricedComplimentary,
          };
        });
        setPackages(rows);
        setLoadError("");
      })
      .catch((error) => {
        console.error("Could not load packages:", error);
        if (active) setLoadError("We couldn't load the packages right now. Please try again shortly or contact us on WhatsApp.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  return (
    <div data-prerender-ready={!loading && !loadError ? "true" : undefined}>
      <PageHead
        title="Cleaning Packages in Nairobi | Concept Cleaning Services"
        description="Explore premium cleaning packages in Nairobi, compare included services and request a tailored quote for your property."
        keywords="cleaning packages Nairobi, home cleaning packages Kenya, professional cleaning packages"
        canonical="https://www.conceptcleaningservices.co.ke/packages"
      />

      <section className="section-padding bg-foreground text-background pt-24 sm:pt-32">
        <div className="max-w-7xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl">
            <h1 className="text-4xl sm:text-5xl font-extrabold mb-4">Our <span className="text-primary">Packages</span></h1>
            <p className="text-background/60 text-lg">Thoughtfully combined cleaning services with clear starting prices and complimentary rewards.</p>
          </motion.div>
        </div>
      </section>

      <section className="section-padding">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="rounded-3xl border border-gold/30 bg-card p-6 shadow-sm sm:flex sm:items-center sm:justify-between sm:gap-8 sm:p-8">
            <div className="max-w-2xl"><p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary">Your space, your combination</p><h2 className="text-2xl font-bold">Build Your Own Package</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Combine any services from our catalogue, choose quantities and request one customised quotation.</p></div>
            <a href="/build-package" className="mt-5 inline-flex shrink-0 items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 sm:mt-0">Create your package <span aria-hidden="true" className="ml-2">→</span></a>
          </div>
          {discount > 0 && (
            <div className="bg-primary/10 border border-primary/20 rounded-xl p-4 text-center">
              <p className="text-primary font-bold text-lg">🎉 {discount}% OFF eligible packages!</p>
            </div>
          )}

          {loading && <p className="text-center text-muted-foreground">Loading packages...</p>}

          {!loading && loadError && (
            <p role="alert" className="text-center text-muted-foreground py-8">{loadError}</p>
          )}

          {!loading && !loadError && packages.length === 0 && (
            <div className="text-center py-12">
              <h2 className="text-xl font-bold mb-2">Packages are being refreshed</h2>
              <p className="text-muted-foreground">Please check back shortly or contact our team for a package recommendation.</p>
            </div>
          )}

          {!loading && packages.length > 0 && (
            <div>
              <div className="mb-6">
                <h2 className="text-2xl font-bold mb-2">Cleaning Packages</h2>
                <p className="text-muted-foreground text-sm">Explore what's included in each package and choose the right option for your property.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {packages.map((pkg) => (
                  <PackageCard key={pkg.id} service={pkg} discount={discount} applyDiscount={applyDiscount} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="section-padding bg-muted/30">
        <div className="max-w-5xl mx-auto space-y-10">
          <div className="max-w-3xl">
            <p className="text-primary text-sm font-semibold uppercase tracking-[0.16em] mb-3">A considered way to care for your space</p>
            <h2 className="text-2xl sm:text-3xl font-bold mb-4">Choose a cleaning package that brings the right services together</h2>
            <p className="text-muted-foreground leading-relaxed">Concept Cleaning packages bring selected cleaning services together in one convenient option. They are designed for homeowners and property teams who want to plan more than one cleaning task at a time, understand what is included and request one coordinated quotation. Browse the available packages above, open a package to review its inclusions, and choose the option that best matches your space.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div><h3 className="text-xl font-semibold mb-3">What should I check before choosing?</h3><p className="text-muted-foreground leading-relaxed">Review the listed services and quantities in each package, then consider the size and condition of the property, the items that need attention and any access arrangements. If you are unsure which combination is suitable, contact our team and describe the work you have in mind. We can help you identify a suitable package or advise whether a separate service quotation is more appropriate.</p></div>
            <div><h3 className="text-xl font-semibold mb-3">How is the final quotation confirmed?</h3><p className="text-muted-foreground leading-relaxed">Package prices are starting points where indicated. The final quotation can depend on the property size, selected options, quantities and the actual scope of work. Review the package details and submit a quotation request with accurate information so the team can confirm the applicable price before you book. No booking should be treated as confirmed until the details have been agreed.</p></div>
            <div><h3 className="text-xl font-semibold mb-3">Can I add another service?</h3><p className="text-muted-foreground leading-relaxed">If you need work that is not listed as part of a package, check the complementary services shown on the package details page or browse our <a href="/services" className="text-primary underline underline-offset-4">cleaning services</a>. Additional work can be discussed as part of your quotation, subject to availability and confirmation by our team.</p></div>
            <div><h3 className="text-xl font-semibold mb-3">Where do you provide package services?</h3><p className="text-muted-foreground leading-relaxed">Concept Cleaning serves Nairobi and selected areas in Kiambu, Kajiado and Machakos counties. Availability can vary by service and location. Include your estate or area when requesting a quote so the team can confirm coverage and scheduling.</p></div>
          </div>
          <div className="rounded-2xl border border-border bg-background p-6 sm:p-8">
            <h2 className="text-xl sm:text-2xl font-bold mb-3">Need help selecting a package?</h2>
            <p className="text-muted-foreground leading-relaxed mb-5">Tell us what you would like cleaned, the size of your property and your preferred timing. We will help you review the available options and prepare a quotation based on the work required.</p>
            <div className="flex flex-wrap gap-3"><a href="/contact" className="inline-flex items-center justify-center rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground">Request a quotation</a><a href="/services" className="inline-flex items-center justify-center rounded-md border border-border px-5 py-3 text-sm font-semibold">Browse services</a></div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Packages;
