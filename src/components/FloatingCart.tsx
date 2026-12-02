import { useState } from "react";
import { ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import ShopCheckout from "@/components/ShopCheckout";

const FloatingCart = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { count, total } = useCart();

  return (
    <>
      <Button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={`Open cart, ${count} item${count === 1 ? "" : "s"}, KES ${total.toLocaleString()}`}
        className="fixed bottom-6 left-4 sm:left-6 z-40 h-14 gap-2 rounded-full px-4 shadow-xl"
      >
        <ShoppingCart aria-hidden="true" className="h-5 w-5" />
        <span className="hidden sm:inline">Cart</span>
        {count > 0 && (
          <>
            <span className="hidden sm:inline text-sm font-semibold">KES {total.toLocaleString()}</span>
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[11px] font-bold text-primary">
              {count > 99 ? "99+" : count}
            </span>
          </>
        )}
      </Button>
      {isOpen && <ShopCheckout onClose={() => setIsOpen(false)} />}
    </>
  );
};

export default FloatingCart;