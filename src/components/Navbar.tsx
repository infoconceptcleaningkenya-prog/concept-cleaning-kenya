import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, User, ChevronUp } from "lucide-react";
import InstallApp from "@/components/InstallApp";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useCurrency } from "@/contexts/CurrencyContext";

const navLinks = [
  { to: "/", label: "Home" },
  { to: "/services", label: "Services" },
  { to: "/commercial", label: "Commercial" },
  { to: "/offers", label: "Offers" },
  { to: "/property-care", label: "Property Care" },
  { to: "/shop", label: "Shop" },
  { to: "/about", label: "About" },
  { to: "/careers", label: "Careers" },
  { to: "/portfolio", label: "Gallery" },
  { to: "/blog", label: "Blog" },
  { to: "/contact", label: "Contact" },
];

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const swipeStartY = useRef<number | null>(null);
  const location = useLocation();
  const { user } = useAuth();
  const { currency, toggleCurrency, exchangeRate, rateUpdatedAt, rateLoading } = useCurrency();

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 12);
    handler();
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  const handleSwipeStart = (event: React.TouchEvent<HTMLButtonElement>) => {
    swipeStartY.current = event.touches[0]?.clientY ?? null;
  };

  const handleSwipeEnd = (event: React.TouchEvent<HTMLButtonElement>) => {
    const endY = event.changedTouches[0]?.clientY;
    if (swipeStartY.current !== null && endY !== undefined && swipeStartY.current - endY > 24) {
      setIsOpen(false);
    }
    swipeStartY.current = null;
  };

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled ? "glass shadow-card" : "bg-gradient-to-b from-navy-deep/85 via-navy-deep/45 to-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3 h-16 sm:h-20">
          <Link to="/" className="flex shrink-0 items-center gap-2.5 group whitespace-nowrap">
            <img src="/icon-192.png" alt="Concept Cleaning Services" className="w-10 h-10 rounded-full bg-white object-contain p-0.5" />
            <div className="flex flex-col leading-none">
              <span className="font-display font-bold text-[15px] text-white tracking-tight">Concept</span>
              <span className="text-[10px] uppercase tracking-[0.18em] text-white/75">Cleaning Co.</span>
            </div>
          </Link>

          <div className="hidden 2xl:flex min-w-0 flex-1 items-center justify-center gap-0">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`relative whitespace-nowrap px-1.5 py-2 text-xs font-medium transition-colors ${
                  location.pathname === link.to ? "text-gold" : "text-white/90 hover:text-gold"
                }`}
              >
                {link.label}
                {location.pathname === link.to && (
                  <span className="absolute left-1/2 -translate-x-1/2 bottom-1 w-1 h-1 rounded-full bg-gold" />
                )}
              </Link>
            ))}
          </div>

          <div className="hidden 2xl:flex shrink-0 items-center gap-1.5">
            <button type="button" onClick={toggleCurrency} title={rateUpdatedAt ? `KES/USD rate updated ${new Date(rateUpdatedAt).toLocaleString()}` : rateLoading ? "Loading exchange rate" : "Exchange rate unavailable"} aria-label={`Display prices in ${currency === "KES" ? "US dollars" : "Kenyan shillings"}`} className="rounded-full border border-white/30 px-3 py-2 text-xs font-bold text-white hover:bg-white/10 transition-colors">{currency} <span className="opacity-70">⇄</span></button>
            <InstallApp />
            {user ? (
              <Button asChild variant="outline" size="sm" className="rounded-full whitespace-nowrap">
                <Link to="/portal"><User className="w-4 h-4 mr-1.5" /> My Portal</Link>
              </Button>
            ) : (
              <Button asChild variant="outline" size="sm" className="rounded-full whitespace-nowrap">
                <Link to="/auth?mode=signup">Join the Family</Link>
              </Button>
            )}
            <Button asChild size="sm" className="whitespace-nowrap">
              <Link to="/booking">Book Now</Link>
            </Button>
          </div>

          <button
            onClick={() => setIsOpen(!isOpen)}
            className="2xl:hidden shrink-0 p-2.5 rounded-xl border border-white/20 bg-navy-deep/70 hover:bg-white/15 text-white shadow-sm transition-colors"
            aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={isOpen}
            aria-controls="mobile-navigation-menu"
          >
            {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {isOpen && (
        <div
          id="mobile-navigation-menu"
          className="2xl:hidden max-h-[calc(100dvh-4rem)] overflow-y-auto bg-white border-t border-slate-200 shadow-2xl"
        >
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            onTouchStart={handleSwipeStart}
            onTouchEnd={handleSwipeEnd}
            aria-label="Swipe up or tap to close navigation menu"
            className="w-full flex flex-col items-center justify-center gap-1 py-2 text-slate-500 hover:text-slate-900"
          >
            <span className="h-1 w-12 rounded-full bg-slate-300" />
            <span className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-widest"><ChevronUp className="w-3 h-3" /> Swipe up to close</span>
          </button>
          <div className="px-4 sm:px-6 pb-4 space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setIsOpen(false)}
                className={`block px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                  location.pathname === link.to ? "bg-gold/15 text-amber-800" : "text-slate-800 hover:text-slate-950 hover:bg-slate-100"
                }`}
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-3 mt-2 border-t border-slate-200 space-y-2">
              <button type="button" onClick={toggleCurrency} className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold text-slate-800 hover:bg-slate-100" aria-label={`Display prices in ${currency === "KES" ? "US dollars" : "Kenyan shillings"}`}>Currency: {currency} · Switch to {currency === "KES" ? "USD" : "KES"}</button>
              <InstallApp />
              {user ? (
                <Button asChild variant="outline" className="w-full rounded-full border-slate-300 text-slate-800 hover:bg-slate-100">
                  <Link to="/portal" onClick={() => setIsOpen(false)}><User className="w-4 h-4 mr-1.5" />My Portal</Link>
                </Button>
              ) : (
                <Button asChild variant="outline" className="w-full rounded-full border-slate-300 text-slate-800 hover:bg-slate-100">
                  <Link to="/auth?mode=signup" onClick={() => setIsOpen(false)}>Join the Family</Link>
                </Button>
              )}
              <Button asChild className="w-full">
                <Link to="/booking" onClick={() => setIsOpen(false)}>Book Now</Link>
              </Button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
