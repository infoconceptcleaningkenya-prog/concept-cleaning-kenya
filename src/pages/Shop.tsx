import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ShoppingCart, Plus, Minus, Package } from "lucide-react";
import { Link } from "react-router-dom";
import { useCart } from "@/contexts/CartContext";
import { motion } from "framer-motion";
import PageHead from "@/components/PageHead";
import ShopCheckout from "@/components/ShopCheckout";
import ProductGallery from "@/components/ProductGallery";
import { getFreeDeliveryRemaining, FREE_DELIVERY_THRESHOLD_VALUE } from "@/lib/delivery";
import { useCurrency } from "@/contexts/CurrencyContext";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.4 } }),
};

const Shop = () => {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCheckout, setShowCheckout] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const { items, addItem, updateQty, removeItem, total, count } = useCart();
  const { formatCurrency } = useCurrency();

  useEffect(() => {
    let mounted = true;
    supabase.from("shop_products").select("*").eq("is_active", true).order("sort_order")
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) console.error("Unable to load shop products:", error.message);
        setProducts(data ?? []);
        setLoading(false);
      });
    return () => { mounted = false; };
  }, []);

  const getCartQty = (id: string) => items.find((i) => i.id === id)?.qty ?? 0;
  const remaining = getFreeDeliveryRemaining(total);

  return (
    <div className="py-12 sm:py-16">
      <PageHead
        title="Cleaning Products Shop in Nairobi | Concept Cleaning"
        description="Shop cleaning products and waste-management essentials from Concept Cleaning. Order online for delivery across Nairobi and nearby counties."
        canonical="https://www.conceptcleaningservices.co.ke/shop"
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-10">
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">🧴 Cleaning Products Shop</h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">Professional-grade cleaning products and waste-management essentials delivered to your door.</p>
          <p className="text-sm text-primary font-semibold mt-2">🎁 FREE delivery on orders of {formatCurrency(FREE_DELIVERY_THRESHOLD_VALUE)} or more!</p>
        </div>

        <section aria-labelledby="shop-range" className="mx-auto mb-12 max-w-4xl space-y-5 text-center">
          <div>
            <h2 id="shop-range" className="text-2xl sm:text-3xl font-bold text-foreground mb-3">Cleaning essentials for home and workplace</h2>
            <p className="text-muted-foreground leading-relaxed">
              Browse the current Concept Cleaning catalogue for practical cleaning supplies and waste-management essentials.
              Available product types may include cleaning detergents, stain-removal products, dustbins and waste containers.
              Product availability, sizes and prices are shown on each live product listing.
            </p>
          </div>
          <div className="grid gap-5 text-left sm:grid-cols-2">
            <article className="rounded-2xl border border-border bg-card p-5">
              <h3 className="font-semibold text-foreground mb-2">Choose the right product</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Read each product description before ordering and check that it is suitable for the surface or cleaning task.
                Follow the manufacturer's directions and keep cleaning products away from children and pets.
              </p>
            </article>
            <article className="rounded-2xl border border-border bg-card p-5">
              <h3 className="font-semibold text-foreground mb-2">Delivery and order support</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Add available products to your cart to review your order. Free delivery applies when the cart reaches
                {formatCurrency(FREE_DELIVERY_THRESHOLD_VALUE)}. For product questions or larger workplace requirements,
                <Link to="/contact" className="ml-1 text-primary underline underline-offset-4">contact our team</Link>.
              </p>
            </article>
          </div>
          <p className="text-sm text-muted-foreground">
            Need the cleaning service rather than supplies? Explore our <Link to="/services" className="text-primary underline underline-offset-4">professional cleaning services</Link>
            {" "}or <Link to="/packages" className="text-primary underline underline-offset-4">curated cleaning packages</Link> across Nairobi and surrounding areas.
          </p>
        </section>

        {selectedProduct && (
          <div className="fixed inset-0 z-50 bg-foreground/50 flex items-center justify-center p-4" onClick={() => setSelectedProduct(null)}>
            <Card className="w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <CardContent className="p-5 space-y-4">
                <ProductGallery mainImage={selectedProduct.image_url} additionalImages={selectedProduct.image_urls || []} name={selectedProduct.name} />
                <h2 className="text-xl font-bold text-foreground">{selectedProduct.name}</h2>
                <p className="text-muted-foreground text-sm">{selectedProduct.description}</p>
                <p className="text-xl font-bold text-primary">{formatCurrency(Number(selectedProduct.price))}</p>
                <Button className="w-full" onClick={() => {
                  addItem({ id: selectedProduct.id, name: selectedProduct.name, price: Number(selectedProduct.price), image_url: selectedProduct.image_url });
                  setSelectedProduct(null);
                }}><ShoppingCart className="w-4 h-4 mr-1" /> Add to Cart</Button>
              </CardContent>
            </Card>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">{[1, 2, 3].map((i) => <Card key={i} className="animate-pulse h-72" />)}</div>
        ) : products.length === 0 ? (
          <div className="mx-auto max-w-2xl py-16 text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-muted"><Package className="h-8 w-8 text-muted-foreground" /></div>
            <h2 className="text-xl font-semibold text-foreground">No products available right now</h2>
            <p className="mt-2 text-sm text-muted-foreground">Check back soon or contact our team for product enquiries.</p>
            <Button asChild variant="outline" className="mt-5"><Link to="/contact">Contact our team</Link></Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((p, i) => {
              const qty = getCartQty(p.id);
              return (
                <motion.div key={p.id} custom={i} initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
                  <Card className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer" onClick={() => setSelectedProduct(p)}>
                    <div className="aspect-[4/3] bg-muted flex items-center justify-center">
                      {p.image_url ? <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" loading="lazy" /> : <Package className="w-16 h-16 text-muted-foreground/40" />}
                    </div>
                    <CardContent className="p-5 space-y-3" onClick={(e) => e.stopPropagation()}>
                      <h3 className="font-semibold text-foreground">{p.name}</h3>
                      <p className="text-sm text-muted-foreground line-clamp-2">{p.description}</p>
                      <p className="text-lg font-bold text-primary">{formatCurrency(Number(p.price))}</p>
                      {qty === 0 ? (
                        <Button className="w-full" onClick={() => addItem({ id: p.id, name: p.name, price: Number(p.price), image_url: p.image_url })}><ShoppingCart className="w-4 h-4 mr-1" /> Add to Cart</Button>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <Button size="icon" variant="outline" onClick={() => updateQty(p.id, qty - 1)}><Minus className="w-4 h-4" /></Button>
                          <span className="font-semibold text-foreground">{qty}</span>
                          <Button size="icon" variant="outline" onClick={() => updateQty(p.id, qty + 1)}><Plus className="w-4 h-4" /></Button>
                          <Button size="sm" variant="destructive" onClick={() => removeItem(p.id)}>Remove</Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}

        {count > 0 && !showCheckout && (
          <motion.div initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-primary text-primary-foreground px-6 py-3 rounded-full shadow-xl flex items-center gap-4">
            <ShoppingCart className="w-5 h-5" />
            <div className="text-center">
              <span className="font-semibold">{count} item{count > 1 ? "s" : ""} — {formatCurrency(total)}</span>
              {remaining > 0 && <p className="text-xs opacity-80">Add {formatCurrency(remaining)} more for FREE delivery 🎁</p>}
            </div>
            <Button size="sm" variant="secondary" onClick={() => setShowCheckout(true)}>Checkout</Button>
          </motion.div>
        )}
        {showCheckout && <ShopCheckout onClose={() => setShowCheckout(false)} />}
      </div>
    </div>
  );
};

export default Shop;
