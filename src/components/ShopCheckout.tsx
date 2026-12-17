import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageCircle, X, Minus, Plus, Truck } from "lucide-react";
import { Link } from "react-router-dom";
import { useCart } from "@/contexts/CartContext";
import { supabase } from "@/integrations/supabase/client";
import { getDeliveryFee, getFreeDeliveryRemaining, FREE_DELIVERY_THRESHOLD_VALUE, type DeliveryZone } from "@/lib/delivery";
import OrderConfirmation from "@/components/OrderConfirmation";
import { useCurrency } from "@/contexts/CurrencyContext";

const ShopCheckout = ({ onClose }: { onClose: () => void }) => {
  const { items, total, updateQty, clearCart } = useCart();
  const { formatCurrency } = useCurrency();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [orderPlaced, setOrderPlaced] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const idempotencyKey = useRef(crypto.randomUUID());

  useEffect(() => {
    supabase.from("delivery_zones").select("id, zone_name, locations, delivery_fee").eq("is_active", true)
      .then(({ data }) => setZones((data as DeliveryZone[]) ?? []));
  }, []);

  const delivery = getDeliveryFee(total, location, zones);
  const grandTotal = total + delivery.fee;
  const remaining = getFreeDeliveryRemaining(total);

  const handleOrder = async () => {
    if (!name.trim() || !phone.trim() || !location.trim() || items.length === 0 || submitting) return;
    setSubmitting(true);
    setErrorMessage("");

    try {
      const payload = {
        idempotency_key: idempotencyKey.current,
        customer_name: name.trim(),
        customer_phone: phone.trim(),
        delivery_address: location.trim(),
        items: items.map((item) => ({ product_id: item.id, quantity: item.qty })),
      };
      const { data, error } = await supabase.functions.invoke("shop-order-submit", { body: payload });
      if (error) throw new Error(error.message || "We could not submit your order.");
      if (!data?.success || !data?.order_number) {
        throw new Error(data?.error || "We could not confirm your order. Please try again.");
      }

      const orderItems = items.map((item) => ({ name: item.name, qty: item.qty, price: item.price }));
      setOrderPlaced({
        orderNumber: data.order_number,
        items: orderItems,
        productTotal: Number(data.product_total),
        deliveryFee: Number(data.delivery_fee),
        grandTotal: Number(data.grand_total),
        customerName: name.trim(),
        customerPhone: phone.trim(),
        location: location.trim(),
        status: "Pending",
      });
      clearCart();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "We could not submit your order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (orderPlaced) return <OrderConfirmation order={orderPlaced} onClose={onClose} />;

  return (
    <div className="fixed inset-0 z-[60] bg-foreground/50 flex items-end sm:items-center justify-center p-4">
      <Card className="w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">🛒 Your Cart</CardTitle>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-muted" aria-label="Close checkout">
            <X className="w-5 h-5" />
          </button>
        </CardHeader>
        <CardContent className="space-y-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-4 py-4 text-center">
              <p className="text-muted-foreground">Your cart is empty</p>
              <Button variant="outline" asChild><Link to="/shop" onClick={onClose}>Browse the Shop</Link></Button>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 pb-3 border-b border-border">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-foreground truncate">{item.name}</p>
                      <p className="text-xs text-muted-foreground">{formatCurrency(item.price)} each</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => updateQty(item.id, item.qty - 1)}><Minus className="w-3 h-3" /></Button>
                      <span className="w-6 text-center text-sm font-semibold">{item.qty}</span>
                      <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => updateQty(item.id, item.qty + 1)}><Plus className="w-3 h-3" /></Button>
                    </div>
                    <p className="text-sm font-semibold w-20 text-right">{formatCurrency(item.price * item.qty)}</p>
                  </div>
                ))}
              </div>

              <div className="bg-muted rounded-lg p-3 space-y-1">
                <div className="flex items-center gap-2 text-sm font-medium"><Truck className="w-4 h-4" /><span>Delivery</span></div>
                {remaining > 0 ? (
                  <p className="text-xs text-primary font-semibold">Add {formatCurrency(remaining)} more to get FREE delivery 🎁</p>
                ) : (
                  <p className="text-xs font-semibold text-primary">You qualify for FREE delivery 🎉</p>
                )}
                {location.trim() && (
                  <p className="text-xs text-muted-foreground">
                    {delivery.freeDelivery
                      ? delivery.areaCovered ? "Free delivery" : "Free-delivery threshold reached; delivery area still needs confirmation"
                      : delivery.areaCovered ? `${delivery.zone}: ${formatCurrency(delivery.fee)}` : "Enter a listed delivery area; our team can confirm other locations"}
                  </p>
                )}
              </div>

              <div className="space-y-1 pt-2">
                <div className="flex justify-between text-sm"><span>Products</span><span>{formatCurrency(total)}</span></div>
                <div className="flex justify-between text-sm"><span>Delivery</span><span>{delivery.freeDelivery ? "FREE 🎉" : `${formatCurrency(delivery.fee)}`}</span></div>
                <div className="flex justify-between text-lg font-bold pt-1"><span>Total</span><span className="text-primary">{formatCurrency(grandTotal)}</span></div>
              </div>

              <div className="space-y-3 pt-2">
                <Input placeholder="Your Name" value={name} onChange={(e) => setName(e.target.value)} maxLength={160} />
                <Input placeholder="Phone Number" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={40} />
                <Input placeholder="Delivery Location (e.g. Westlands, Ruaka)" value={location} onChange={(e) => setLocation(e.target.value)} maxLength={500} />
              </div>

              {errorMessage && <p role="alert" className="text-sm text-destructive">{errorMessage}</p>}
              <Button className="w-full" size="lg" onClick={handleOrder}
                disabled={!name.trim() || !phone.trim() || !location.trim() || submitting || items.length === 0}>
                <MessageCircle className="w-4 h-4 mr-2" /> {submitting ? "Submitting order…" : `Place Order — ${formatCurrency(grandTotal)}`}
              </Button>
              <p className="text-xs text-muted-foreground text-center">Free delivery on orders of {formatCurrency(FREE_DELIVERY_THRESHOLD_VALUE)} or more. Orders are confirmed after successful submission.</p>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ShopCheckout;
