import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageCircle, X, Minus, Plus } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { whatsappLink } from "@/lib/whatsapp";

const ShopCheckout = ({ onClose }: { onClose: () => void }) => {
  const { items, total, updateQty, removeItem, clearCart } = useCart();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");

  const buildMessage = () => {
    const productList = items
      .map((i) => `• ${i.name} x${i.qty} — KES ${(i.price * i.qty).toLocaleString()}`)
      .join("\n");
    return `Hello Concept Cleaning Services,\n\nI would like to order the following products:\n\n${productList}\n\nTotal Amount: KES ${total.toLocaleString()}\n\nMy Details:\nName: ${name}\nPhone: ${phone}\nLocation: ${location}\n\nPlease confirm my order.`;
  };

  const handleOrder = () => {
    if (!name.trim() || !phone.trim() || !location.trim()) return;
    window.open(whatsappLink(buildMessage()), "_blank");
    clearCart();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-foreground/50 flex items-end sm:items-center justify-center p-4">
      <Card className="w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">🛒 Your Cart</CardTitle>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-muted">
            <X className="w-5 h-5" />
          </button>
        </CardHeader>
        <CardContent className="space-y-4">
          {items.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">Your cart is empty</p>
          ) : (
            <>
              <div className="space-y-3">
                {items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 pb-3 border-b border-border">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-foreground truncate">{item.name}</p>
                      <p className="text-xs text-muted-foreground">KES {item.price.toLocaleString()} each</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => updateQty(item.id, item.qty - 1)}>
                        <Minus className="w-3 h-3" />
                      </Button>
                      <span className="w-6 text-center text-sm font-semibold">{item.qty}</span>
                      <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => updateQty(item.id, item.qty + 1)}>
                        <Plus className="w-3 h-3" />
                      </Button>
                    </div>
                    <p className="text-sm font-semibold w-20 text-right">KES {(item.price * item.qty).toLocaleString()}</p>
                  </div>
                ))}
              </div>

              <div className="flex justify-between text-lg font-bold pt-2">
                <span>Total</span>
                <span className="text-primary">KES {total.toLocaleString()}</span>
              </div>

              <div className="space-y-3 pt-2">
                <Input placeholder="Your Name" value={name} onChange={(e) => setName(e.target.value)} />
                <Input placeholder="Phone Number" value={phone} onChange={(e) => setPhone(e.target.value)} />
                <Input placeholder="Delivery Location" value={location} onChange={(e) => setLocation(e.target.value)} />
              </div>

              <Button
                className="w-full"
                size="lg"
                onClick={handleOrder}
                disabled={!name.trim() || !phone.trim() || !location.trim()}
              >
                <MessageCircle className="w-4 h-4 mr-2" /> Order via WhatsApp
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ShopCheckout;
