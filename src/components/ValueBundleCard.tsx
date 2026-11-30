import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronDown, ChevronUp, Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WebsiteBundle } from "@/lib/website-service-intake";

interface ValueBundleCardProps {
  bundle: WebsiteBundle;
}

const formatBundlePrice = (price: number, currency: string) =>
  `${currency || "KES"} ${Number(price).toLocaleString("en-KE", { maximumFractionDigits: 0 })}`;

const ValueBundleCard = ({ bundle }: ValueBundleCardProps) => {
  const [expanded, setExpanded] = useState(false);
  const complimentaryItems = bundle.items.filter((item) => item.complimentary);
  const includedItems = bundle.items.filter((item) => !item.complimentary);
  const premium = bundle.offer_key.startsWith("premium_");

  return (
    <article className="rounded-3xl bg-card border border-border/70 hover:border-gold/60 hover:shadow-lg transition-all p-6 flex flex-col h-full">
      <div className="flex items-start justify-between gap-3 mb-3">
        <span className="text-[10px] font-semibold tracking-[0.18em] uppercase text-gold-dark bg-gold/10 px-3 py-1 rounded-full">
          {premium ? "Premium Collection" : "Essential Collection"}
        </span>
        {bundle.featured && <span className="text-[10px] font-semibold uppercase tracking-wider text-primary">Featured</span>}
      </div>
      <h3 className="font-display text-xl font-semibold text-foreground mb-2">{bundle.title}</h3>
      <p className="text-sm text-muted-foreground leading-relaxed mb-4 flex-1">{bundle.description}</p>
      <div className="rounded-2xl bg-primary/5 border border-primary/10 p-4 mb-4">
        <p className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground mb-1">Starting from</p>
        <p className="font-display text-2xl font-bold text-primary">{formatBundlePrice(bundle.price_value, bundle.currency)}</p>
        <p className="text-[11px] text-muted-foreground mt-1">Final quotation depends on property size and confirmed scope.</p>
      </div>
      <button type="button" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}
        className="flex items-center justify-between w-full text-sm font-semibold text-primary py-2 mb-2">
        <span>View package inclusions</span>
        {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>
      {expanded && (
        <div className="space-y-3 mb-4">
          {includedItems.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Included services</p>
              <ul className="space-y-2">
                {includedItems.map((item) => (
                  <li key={item.id} className="text-xs text-foreground flex justify-between gap-3">
                    <span>{item.item_label || item.service_name}</span>
                    <span className="text-muted-foreground whitespace-nowrap">× {item.quantity}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {complimentaryItems.length > 0 && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-800 mb-2 flex items-center gap-1.5">
                <Gift className="w-3.5 h-3.5" /> Complimentary benefits
              </p>
              <ul className="space-y-1.5">
                {complimentaryItems.map((item) => (
                  <li key={item.id} className="text-xs text-emerald-900 flex justify-between gap-3">
                    <span>{item.item_label || item.service_name}</span>
                    <span className="whitespace-nowrap">× {item.quantity}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {bundle.terms && <p className="text-[11px] text-muted-foreground">{bundle.terms}</p>}
        </div>
      )}
      <Button asChild className="w-full mt-auto">
        <Link to={`/booking?bundle=${encodeURIComponent(bundle.id)}`}>
          Choose this bundle <ArrowRight className="w-4 h-4 ml-2" />
        </Link>
      </Button>
    </article>
  );
};

export default ValueBundleCard;
