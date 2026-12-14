export const getPackageValueSummary = (bundle: any) => {
  const items = Array.isArray(bundle?.items) ? bundle.items : [];
  const normalValue = items.reduce((sum: number, item: any) => {
    const quantity = Math.max(0, Number(item.quantity ?? 1));
    const unitValue = Number(item.reference_unit_value ?? (item.complimentary ? 0 : item.individual_price ?? 0));
    return sum + Math.max(0, unitValue) * quantity;
  }, 0);
  const packagePrice = Math.max(0, Number(bundle?.price_value ?? 0));
  return {
    normalValue,
    packagePrice,
    savings: Math.max(0, normalValue - packagePrice),
    hasUnpricedComplimentary: items.some((item: any) => item.complimentary && Number(item.reference_unit_value ?? 0) <= 0),
  };
};
