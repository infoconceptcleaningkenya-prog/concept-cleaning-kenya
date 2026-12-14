import { Link } from "react-router-dom";
import { Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { getRewardTier } from "@/lib/rewards";

interface PackageCardProps {
  service: any;
  discount?: number;
  applyDiscount?: (v: number) => number;
}

// Curated, real interior and professional-cleaning photography from Unsplash.
// The image is selected from the package name and description so unrelated
// packages do not all inherit the same generic cleaning photograph.
const packageImage = (service: any) => {
  const text = `${service.name ?? ""} ${service.description ?? ""}`.toLowerCase();
  // Specific service matches must run before broad words such as "family" or "home".
  const photos: Array<[RegExp, string]> = [
    [/fumig|pest control|cockroach|bedbug|termite|rodent/, "https://fumigacionpanama.com/wp-content/uploads/2025/08/fumigaciones-panama-control-de-plagas-panama.jpg"],
    [/mattress/, "https://getcarpetcleaningorlando.com/clientuploads/blogs/2026/Dan_Dan_the_Carpet_Man-mattress_cleaning.png"],
    [/sofa|upholstery|curtain|fabric|chair/, "photo-1555041469-a586c61ea9bc"],
    [/carpet|rug/, "photo-1600210492486-724fe5c67fb0"],
    [/car interior|vehicle|auto detailing|car detailing/, "photo-1503376780353-7e6692767b70"],
    [/office|commercial|workplace|washroom/, "photo-1497366754035-f200968a6e72"],
    [/kitchen|cooker|fridge/, "photo-1556911220-e15b29be8c8f"],
    [/bathroom|toilet|hygiene/, "photo-1620626011761-996317b8d101"],
    [/cabro|paving|outdoor|compound|garden|perimeter/, "photo-1600585154340-be6161a56a0c"],
    [/airbnb|guest|move.?in|move.?out|handover|rental/, "photo-1600607687920-4e2a09cf159d"],
    [/deep clean|spring clean|intensive/, "photo-1600607687939-ce8a6c25118c"],
    [/essential.*family|family.*fresh|family home|home|house|family|residential/, "photo-1600607687920-4e2a09cf159d"],
  ];
  const match = photos.find(([pattern]) => pattern.test(text));
  const selected = match?.[1] ?? "photo-1600607687939-ce8a6c25118c";
  return selected.startsWith("http")
    ? selected
    : `https://images.unsplash.com/${selected}?auto=format&fit=crop&fm=webp&w=640&q=40`;
};

const PackageCard = ({ service, discount = 0, applyDiscount }: PackageCardProps) => {
  const price = Number(service.price_value ?? 0);
  const hasPrice = Number.isFinite(price) && price > 0;
  const isStarting = service.price_mode === "starting_from";
  const discountedPrice = applyDiscount && hasPrice ? applyDiscount(price) : price;
  const reward = hasPrice ? getRewardTier(price) : null;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
      className="overflow-hidden rounded-2xl bg-cream border border-gold/40 hover:border-terracotta/60 shadow-card hover:shadow-soft transition-all flex flex-col">
      <div className="relative h-44 sm:h-52 bg-muted overflow-hidden">
        <img src={packageImage(service)} alt={`${service.name} package — professionally maintained home and interiors`} loading="lazy" decoding="async" width="640" height="420" className="w-full h-full object-cover transition-transform duration-500 hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/25 to-transparent pointer-events-none" />
      </div>
      <div className="p-6 flex flex-col flex-1">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-bold text-lg leading-snug">{service.name}</h3>
          {reward && <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-terracotta/15 text-terracotta-dark">{reward.label}</span>}
        </div>
        <p className="text-muted-foreground text-sm mb-4 line-clamp-3">{service.description?.split("Includes")[0]?.trim()}</p>
        <div className="mb-4">
          {hasPrice ? <><span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{isStarting ? "Starting from" : "Package price"}</span><p className="text-2xl font-bold text-terracotta-dark">KES {discountedPrice.toLocaleString("en-KE")}</p></> : <><span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Tailored to your requirements</span><p className="text-lg font-bold text-terracotta-dark">Request a quotation</p></>}
          {discount > 0 && hasPrice && <span className="text-xs text-muted-foreground line-through">KES {price.toLocaleString("en-KE")}</span>}
        </div>
        {hasPrice && <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">{service.has_unpriced_complimentary ? "Verified normal value" : "Normal value"} · KES {Number(service.normal_value ?? 0).toLocaleString("en-KE")}</p>
          <p className="mt-1 text-sm font-extrabold text-emerald-800">YOU SAVE KES {(Number(service.savings_value ?? 0) + Math.max(0, price - discountedPrice)).toLocaleString("en-KE")}</p>
          {service.has_unpriced_complimentary && <p className="mt-1 text-[11px] leading-5 text-emerald-800">Additional complimentary extras are included at KES 0; their standalone value is not included in this figure yet.</p>}
        </div>}
        {reward && <div className="mb-4 p-3 rounded-xl bg-accent/50"><p className="text-xs font-semibold text-muted-foreground uppercase mb-1.5">🎁 Free rewards</p><ul className="space-y-1">{reward.items.map((item) => <li key={item} className="text-sm flex items-center gap-1.5"><Gift className="w-3.5 h-3.5 text-primary shrink-0" />{item}</li>)}</ul></div>}
        <Button asChild className="w-full mt-auto"><Link to={`/packages/${service.id}`}>See Package Details</Link></Button>
      </div>
    </motion.div>
  );
};

export default PackageCard;
