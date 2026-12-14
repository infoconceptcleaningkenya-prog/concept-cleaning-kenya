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
    <div>
      <PageHead
        title="Cleaning Packages in Nairobi | Concept Cleaning Services"
        description="Explore Concept Cleaning's home cleaning packages, included services and starting prices across Nairobi and surrounding areas."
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
    </div>
  );
};

export default Packages;
