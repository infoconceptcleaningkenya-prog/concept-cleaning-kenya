import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Currency = "KES" | "USD";

interface CurrencyContextValue {
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  toggleCurrency: () => void;
  exchangeRate: number | null;
  rateUpdatedAt: string | null;
  rateLoading: boolean;
  formatCurrency: (kesAmount: number, options?: Intl.NumberFormatOptions) => string;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);
const CURRENCY_KEY = "concept-display-currency";
const RATE_CACHE_KEY = "concept-kes-usd-rate";
const RATE_URL = "https://open.er-api.com/v6/latest/KES";

type CachedRate = { rate: number; updatedAt: string };

const readCachedRate = (): CachedRate | null => {
  try {
    const parsed = JSON.parse(localStorage.getItem(RATE_CACHE_KEY) || "null");
    return parsed && Number.isFinite(parsed.rate) && parsed.rate > 0 ? parsed : null;
  } catch {
    return null;
  }
};

export const CurrencyProvider = ({ children }: { children: ReactNode }) => {
  const [currency, setCurrencyState] = useState<Currency>(() => {
    try { return localStorage.getItem(CURRENCY_KEY) === "USD" ? "USD" : "KES"; } catch { return "KES"; }
  });
  const [cachedRate, setCachedRate] = useState<CachedRate | null>(readCachedRate);
  const [rateLoading, setRateLoading] = useState(true);

  const setCurrency = useCallback((next: Currency) => {
    setCurrencyState(next);
    try { localStorage.setItem(CURRENCY_KEY, next); } catch { /* session still works */ }
  }, []);

  const toggleCurrency = useCallback(() => setCurrency(currency === "KES" ? "USD" : "KES"), [currency, setCurrency]);

  useEffect(() => {
    let active = true;
    const loadRate = async () => {
      setRateLoading(true);
      try {
        const response = await fetch(RATE_URL, { headers: { Accept: "application/json" } });
        if (!response.ok) throw new Error("Exchange-rate service unavailable");
        const data = await response.json();
        const rate = Number(data?.rates?.USD);
        if (!Number.isFinite(rate) || rate <= 0) throw new Error("Invalid exchange rate");
        const next = { rate, updatedAt: new Date().toISOString() };
        if (!active) return;
        setCachedRate(next);
        try { localStorage.setItem(RATE_CACHE_KEY, JSON.stringify(next)); } catch { /* cache is optional */ }
      } catch {
        // Retain the last successfully fetched rate. Never invent a fallback exchange rate.
      } finally {
        if (active) setRateLoading(false);
      }
    };
    void loadRate();
    const interval = window.setInterval(loadRate, 6 * 60 * 60 * 1000);
    return () => { active = false; window.clearInterval(interval); };
  }, []);

  const formatCurrency = useCallback((kesAmount: number, options: Intl.NumberFormatOptions = {}) => {
    const amount = Number.isFinite(Number(kesAmount)) ? Number(kesAmount) : 0;
    if (currency === "USD") {
      if (!cachedRate?.rate) return "USD rate unavailable";
      return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2, ...options })
        .format(amount * cachedRate.rate);
    }
    return new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 0, ...options })
      .format(amount);
  }, [currency, cachedRate]);

  const value = useMemo(() => ({
    currency, setCurrency, toggleCurrency,
    exchangeRate: cachedRate?.rate ?? null,
    rateUpdatedAt: cachedRate?.updatedAt ?? null,
    rateLoading, formatCurrency,
  }), [currency, setCurrency, toggleCurrency, cachedRate, rateLoading, formatCurrency]);

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
};

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) throw new Error("useCurrency must be used inside CurrencyProvider");
  return context;
};
