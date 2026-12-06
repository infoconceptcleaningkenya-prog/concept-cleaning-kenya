export interface DeliveryZone {
  id: string;
  zone_name: string;
  locations: string[];
  delivery_fee: number;
}

const FREE_DELIVERY_THRESHOLD = 2000;
const STANDARD_DELIVERY_FEE = 400;

export const getDeliveryFee = (
  productTotal: number,
  location: string,
  zones: DeliveryZone[]
): { fee: number; zone: string | null; freeDelivery: boolean; areaCovered: boolean } => {
  const locationLower = location.toLowerCase().trim();
  const match = locationLower ? zones.find((zone) =>
    (zone.locations || []).some((area) => locationLower.includes(area.toLowerCase()))
  ) : undefined;

  if (productTotal >= FREE_DELIVERY_THRESHOLD) {
    return { fee: 0, zone: match?.zone_name ?? null, freeDelivery: true, areaCovered: Boolean(match) };
  }
  if (!locationLower) return { fee: STANDARD_DELIVERY_FEE, zone: null, freeDelivery: false, areaCovered: false };
  if (match) {
    return { fee: Number(match.delivery_fee) || STANDARD_DELIVERY_FEE, zone: match.zone_name, freeDelivery: false, areaCovered: true };
  }

  return { fee: STANDARD_DELIVERY_FEE, zone: "Area confirmation required", freeDelivery: false, areaCovered: false };
};

export const getFreeDeliveryRemaining = (productTotal: number) =>
  Math.max(0, FREE_DELIVERY_THRESHOLD - productTotal);

export const FREE_DELIVERY_THRESHOLD_VALUE = FREE_DELIVERY_THRESHOLD;

export const generateOrderNumber = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `ORD-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${rand}`;
};

export const deliveryStatusMessages: Record<string, string> = {
  Pending: "Hello, your order has been received and is being processed.",
  Confirmed: "Your order has been confirmed and will be prepared for delivery.",
  "Out for Delivery": "Your order is on the way 🚚",
  Delivered: "Your order has been delivered successfully. Thank you for choosing us!",
};
