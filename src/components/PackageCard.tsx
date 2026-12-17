import { Link } from "react-router-dom";
import { Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { getRewardTier } from "@/lib/rewards";
import { useCurrency } from "@/contexts/CurrencyContext";

interface PackageCardProps {
  service: any;
  discount?: number;
  applyDiscount?: (v: number) => number;
}

// Choose the package's main promise rather than incidental words in its description.
const packageImage = (service: any) => {
  const name = String(service.name ?? "").toLowerCase();
  const text = `${name} ${String(service.description ?? "").toLowerCase()}`;
  const images: Array<[RegExp, string]> = [
    [/bedroom freshness|executive bedroom retreat/, "https://dolunayyikama.com/assets/service_yatak.png"],
    [/home & hygiene|hygiene bundle/, "https://fumigacionpanama.com/wp-content/uploads/2025/08/fumigaciones-panama-control-de-plagas-panama.jpg"],
    [/luxury carpet|carpet & upholstery revival/, "https://images.leadconnectorhq.com/image/f_webp/q_80/r_1200/u_https%3A/assets.cdn.filesafe.space/CjrJD2ErR1xIovjCzjTs/media/69af2ec4248bef4d680b3a98.jpg"],
    [/grand exterior|exterior.*refresh/, "https://www.binx.ca/images/optimized/pressure-patio-stones.png"],
    [/grand move-in|move-in fresh start|post.?construction/, "https://www.freshcarecleaning.com/img/construction_cleanup.png"],
    [/fresh living|signature living/, "https://efe-temizlik.com.tr/uploads/1775815905868-be54o9.png"],
    [/complete family care|family fresh home|family wellness home|family wellness home/, "https://images.unsplash.com/photo-1758272421516-9593de0fb5bf?auto=format&fit=crop&fm=webp&w=900&q=65"],
    [/mattress|bedroom/, "https://dolunayyikama.com/assets/service_yatak.png"],
    [/fumig|pest control|cockroach|bedbug|termite|rodent/, "https://fumigacionpanama.com/wp-content/uploads/2025/08/fumigaciones-panama-control-de-plagas-panama.jpg"],
    [/sofa|upholstery|curtain|fabric|chair/, "https://efe-temizlik.com.tr/uploads/1775815905868-be54o9.png"],
    [/carpet|rug/, "https://images.leadconnectorhq.com/image/f_webp/q_80/r_1200/u_https%3A/assets.cdn.filesafe.space/CjrJD2ErR1xIovjCzjTs/media/69af2ec4248bef4d680b3a98.jpg"],
    [/car interior|vehicle|auto detailing|car detailing/, "https://www.gtaworks.com/services/shampoo.jpg"],
    [/post.?construction|move.?in|move.?out|handover|rental/, "https://www.freshcarecleaning.com/img/construction_cleanup.png"],
    [/office|commercial|workplace/, "https://images.unsplash.com/photo-1781637590564-01c65dbf2039?auto=format&fit=crop&fm=webp&w=900&q=65"],
    [/cabro|paving|outdoor|compound|garden|perimeter/, "https://www.binx.ca/images/optimized/pressure-patio-stones.png"],
    [/deep clean|spring clean|intensive|general clean|home|house|family|residential/, "https://images.unsplash.com/photo-1758272421516-9593de0fb5bf?auto=format&fit=crop&fm=webp&w=900&q=65"],
  ];
  const match = images.find(([pattern]) => pattern.test(name)) ?? images.find(([pattern]) => pattern.test(text));
  return match?.[1] ?? "https://images.unsplash.com/photo-1758272421516-9593de0fb5bf?auto=format&fit=crop&fm=webp&w=900&q=65";
};

const PACKAGE_IMAGE_FALLBACK = "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=80";

const PackageCard = ({ service, discount = 0, applyDiscount }: PackageCardProps) => {
  const { formatCurrency } = useCurrency();
  const price = Number(service.price_value ?? 0);
  const hasPrice = Number.isFinite(price) && price > 0;
  const isStarting = service.price_mode === "starting_from";
  const discountedPrice = applyDiscount && hasPrice ? applyDiscount(price) : price;
  const reward = hasPrice ? getRewardTier(price) : null;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
      className="overflow-hidden rounded-2xl bg-cream border border-gold/40 hover:border-terracotta/60 shadow-card hover:shadow-soft transition-all flex flex-col">
      <div className="relative h-44 sm:h-52 bg-muted overflow-hidden">
        <img src={packageImage(service)} alt={`${service.name} package photography`} loading="lazy" decoding="async" width="640" height="420" onError={(event) => { const image = event.currentTarget; if (image.dataset.fallbackApplied !== "true") { image.dataset.fallbackApplied = "true"; image.src = PACKAGE_IMAGE_FALLBACK; } else { image.style.visibility = "hidden"; } }} className="w-full h-full object-cover transition-transform duration-500 hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/25 to-transparent pointer-events-none" />
      </div>
      <div className="p-6 flex flex-col flex-1">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-bold text-lg leading-snug">{service.name}</h3>
          {reward && <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-terracotta/15 text-terracotta-dark">{reward.label}</span>}
        </div>
        <p className="text-muted-foreground text-sm mb-4 line-clamp-3">{service.description?.split("Includes")[0]?.trim()}</p>
        <div className="mb-4">
          {hasPrice ? <><span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{isStarting ? "Starting from" : "Package price"}</span><p className="text-2xl font-bold text-terracotta-dark">{formatCurrency(discountedPrice)}</p></> : <><span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Tailored to your requirements</span><p className="text-lg font-bold text-terracotta-dark">Request a quotation</p></>}
          {discount > 0 && hasPrice && <span className="text-xs text-muted-foreground line-through">{formatCurrency(price)}</span>}
        </div>
        {hasPrice && <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">{service.has_unpriced_complimentary ? "Verified normal value" : "Normal value"} · {formatCurrency(Number(service.normal_value ?? 0))}</p>
          <p className="mt-1 text-sm font-extrabold text-emerald-800">YOU SAVE {formatCurrency(Number(service.savings_value ?? 0) + Math.max(0, price - discountedPrice))}</p>
          {service.has_unpriced_complimentary && <p className="mt-1 text-[11px] leading-5 text-emerald-800">Additional complimentary extras are included free of charge; their standalone value is not included in this figure yet.</p>}
        </div>}
        {reward && <div className="mb-4 p-3 rounded-xl bg-accent/50"><p className="text-xs font-semibold text-muted-foreground uppercase mb-1.5">🎁 Free rewards</p><ul className="space-y-1">{reward.items.map((item) => <li key={item} className="text-sm flex items-center gap-1.5"><Gift className="w-3.5 h-3.5 text-primary shrink-0" />{item}</li>)}</ul></div>}
        <Button asChild className="w-full mt-auto"><Link to={`/packages/${service.id}`}>See Package Details</Link></Button>
      </div>
    </motion.div>
  );
};

export default PackageCard;
