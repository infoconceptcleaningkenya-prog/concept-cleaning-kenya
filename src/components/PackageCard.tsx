import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ChevronUp, Gift, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { getRewardTier } from "@/lib/rewards";
import { whatsappLink } from "@/lib/whatsapp";

interface PackageCardProps {
  service: any;
  discount?: number;
  applyDiscount?: (v: number) => number;
}

const PackageCard = ({ service, discount = 0, applyDiscount }: PackageCardProps) => {
  const [expanded, setExpanded] = useState(false);
  const price = Number(service.price_value ?? 0);
  const discountedPrice = applyDiscount ? applyDiscount(price) : price;
  const reward = getRewardTier(price);
  const included: any[] = service.includedServices ?? [];
  const isQuote = ["quote", "custom"].includes(String(service.price_type).toLowerCase()) || price <= 0;
  const priceLabel = isQuote
    ? "Request a Quote"
    : service.price_type === "starting_from"
      ? `From KES ${discountedPrice.toLocaleString()}`
      : `KES ${discountedPrice.toLocaleString()}`;

  const waMessage = `Hello Concept Cleaning Services,\n\nI would like to enquire about this package:\n\nPackage: ${service.name}\n\nServices included:\n${included.map((item) => `- ${item.item_label}${item.size_label ? ` (${item.size_label})` : ""}${item.complimentary ? " — Complimentary" : ""}`).join("\n")}\n\nPrice: ${priceLabel}\n\nPlease confirm the scope and availability.`;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
      className="rounded-2xl bg-cream border border-gold/40 hover:border-terracotta/60 shadow-card hover:shadow-soft transition-all p-6 flex flex-col">
      <div className="flex items-start justify-between mb-2">
        <h3 className="font-bold text-lg">{service.name}</h3>
        {reward && <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-terracotta/15 text-terracotta-dark">{reward.label} Reward</span>}
      </div>
      <p className="text-muted-foreground text-sm mb-3 line-clamp-3">{service.description}</p>
      <div className="mb-3">
        {discount > 0 && !isQuote && <span className="text-sm text-muted-foreground line-through mr-2">KES {price.toLocaleString()}</span>}
        <span className="text-xl font-bold text-terracotta-dark">{priceLabel}</span>
      </div>
      <button onClick={() => setExpanded(!expanded)} className="flex items-center gap-1 text-sm font-semibold text-terracotta-dark mb-3">
        {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        {expanded ? "Hide Package Details" : "View Package Details"}
      </button>
      <AnimatePresence>
        {expanded && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
          {included.length > 0 && <div className="mb-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase mb-1.5">Services Included</p>
            <ul className="space-y-2">{included.map((item, index) => <li key={`${item.item_label}-${index}`} className="text-sm">
              <span className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 mt-1.5" /><span>{item.item_label}{item.complimentary && <strong className="text-primary"> (Complimentary)</strong>}{item.quantity > 1 ? ` × ${item.quantity}` : ""}{item.size_label ? <span className="block text-xs text-muted-foreground">{item.size_label}</span> : null}</span></span>
            </li>)}</ul>
          </div>}
          {reward && <div className="mb-3 p-3 rounded-xl bg-accent/50">
            <p className="text-xs font-semibold text-muted-foreground uppercase mb-1.5">Free Rewards</p>
            <ul className="space-y-1">{reward.items.map((item) => <li key={item} className="text-sm flex items-center gap-1.5"><Gift className="w-3.5 h-3.5 text-primary shrink-0" />{item}</li>)}</ul>
          </div>}
        </motion.div>}
      </AnimatePresence>
      <div className="flex gap-2 mt-auto pt-2">
        <Button asChild size="sm" className="flex-1"><Link to={`/booking?service=${encodeURIComponent(service.name)}`}>Enquire / Book</Link></Button>
        <Button asChild size="sm" variant="outline" className="text-[hsl(142,70%,45%)] border-[hsl(142,70%,45%)]">
          <a href={whatsappLink(waMessage)} target="_blank" rel="noopener noreferrer"><MessageCircle className="w-4 h-4" /></a>
        </Button>
      </div>
    </motion.div>
  );
};

export default PackageCard;
