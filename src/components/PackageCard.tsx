import { Link } from "react-router-dom";
import { Gift, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { getRewardTier } from "@/lib/rewards";
import { whatsappLink } from "@/lib/whatsapp";

interface PackageCardProps {
  service: any;
  discount?: number;
  applyDiscount?: (v: number) => number;
}

// Small, responsive photographic thumbnails. The CDN transformation keeps
// card imagery lightweight while retaining a natural, premium photographic look.
const packageImage = (service: any) => {
  const text = `${service.name ?? ""} ${service.description ?? ""}`.toLowerCase();
  const image = /office|commercial|workplace|washroom/.test(text)
    ? "photo-1497366754035-f200968a6e72"
    : /pest|fumig|cockroach|bedbug|protection|sanitis/.test(text)
      ? "photo-1581578731548-c64695cc6952"
      : /carpet|rug|sofa|upholstery|curtain|fabric|chair/.test(text)
        ? "photo-1555041469-a586c61ea9bc"
        : /bedroom|mattress|sleep|bed\b/.test(text)
          ? "photo-1616486338812-3dadae4b4ace"
          : /kitchen|cooker|fridge/.test(text)
            ? "photo-1556911220-e15b29be8c8f"
            : /bathroom|toilet|hygiene/.test(text)
              ? "photo-1620626011761-996317b8d101"
              : /estate|villa|grand|exterior|property/.test(text)
                ? "photo-1600585154340-be6161a56a0c"
                : /airbnb|guest|move-in|move-out|landlord/.test(text)
                  ? "photo-1600607687939-ce8a6c25118c"
                  : "photo-1600607687920-4e2a09cf159d";
  return `https://images.unsplash.com/${image}?auto=format&fit=crop&w=320&h=190&q=35`;
};

const PackageCard = ({ service, discount = 0, applyDiscount }: PackageCardProps) => {
  const price = Number(service.price_value ?? 0);
  const pricePrefix = service.price_mode === "starting_from" ? "From " : "";
  const discountedPrice = applyDiscount ? applyDiscount(price) : price;
  const reward = getRewardTier(price);
  const waMessage = `Hello Concept Cleaning Services, I am interested in the ${service.name} package. Please assist me with availability and a quotation.`;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
      className="overflow-hidden rounded-2xl bg-cream border border-gold/40 hover:border-terracotta/60 shadow-card hover:shadow-soft transition-all flex flex-col">
      <div className="relative h-40 sm:h-44 bg-muted overflow-hidden">
        <img
          src={packageImage(service)}
          alt={`${service.name} professional cleaning package`}
          loading="lazy"
          decoding="async"
          width="320"
          height="190"
          className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/25 to-transparent pointer-events-none" />
      </div>
      <div className="p-6 flex flex-col flex-1">
        <div className="flex items-start justify-between mb-2">
          <h3 className="font-bold text-lg">{service.name}</h3>
          {reward && <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-terracotta/15 text-terracotta-dark">{reward.label}</span>}
        </div>
        <p className="text-muted-foreground text-sm mb-3 line-clamp-2">{service.description?.split("Includes")[0]?.trim()}</p>
        <div className="mb-3">
          {discount > 0 && <span className="text-sm text-muted-foreground line-through mr-2">KES {price.toLocaleString()}</span>}
          <span className="text-xl font-bold text-terracotta-dark">{pricePrefix}KES {discountedPrice.toLocaleString()}</span>
        </div>
        {reward && <div className="mb-3 p-3 rounded-xl bg-accent/50">
          <p className="text-xs font-semibold text-muted-foreground uppercase mb-1.5">🎁 Free Rewards</p>
          <ul className="space-y-1">{reward.items.map((item) => <li key={item} className="text-sm flex items-center gap-1.5"><Gift className="w-3.5 h-3.5 text-primary shrink-0" />{item}</li>)}</ul>
        </div>}
        <div className="flex gap-2 mt-auto pt-2">
          <Button asChild size="sm" className="flex-1"><Link to={`/packages/${service.id}`}>See Details</Link></Button>
          <Button asChild size="sm" variant="outline" className="text-[hsl(142,70%,45%)] border-[hsl(142,70%,45%)]">
            <a href={whatsappLink(waMessage)} target="_blank" rel="noopener noreferrer"><MessageCircle className="w-4 h-4" /></a>
          </Button>
        </div>
      </div>
    </motion.div>
  );
};

export default PackageCard;
