import { useCallback, useEffect, useState } from "react";
import { Download, LoaderCircle, Share, X } from "lucide-react";
import { Button } from "@/components/ui/button";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

const DISMISS_KEY = "concept-pwa-prompt-dismissed-at";
const DISMISS_FOR_DAYS = 7;

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

const InstallApp = ({ prominent = false }: { prominent?: boolean }) => {
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [installMessage, setInstallMessage] = useState<string | null>(null);

  const openInstall = useCallback(async () => {
    setInstallMessage(null);

    if (!installEvent) {
      setShowGuide(true);
      setInstallMessage(
        "Your current browser has not made its install prompt available. Open this website directly in Chrome, then use the browser menu and choose Install app or Add to Home screen."
      );
      return;
    }

    setInstalling(true);
    try {
      await installEvent.prompt();
      const choice = await installEvent.userChoice;
      if (choice.outcome === "accepted") {
        setInstalled(true);
        setShowGuide(false);
      } else {
        setInstallMessage("Installation was cancelled. You can try again whenever you are ready.");
      }
    } catch (error) {
      console.error("Concept app installation prompt failed:", error);
      setInstallMessage(
        "The browser could not open its installation prompt. Open this website in Chrome and choose Install app from the browser menu."
      );
    } finally {
      setInstalling(false);
      setInstallEvent(null);
    }
  }, [installEvent]);

  const dismissGuide = useCallback(() => {
    setShowGuide(false);
    setInstallMessage(null);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Installation remains available from the navbar.
    }
  }, []);

  useEffect(() => {
    setIsIOS(/iphone|ipad|ipod/i.test(window.navigator.userAgent));
    if (isStandalone()) {
      setInstalled(true);
      return;
    }

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallPromptEvent);
      setInstallMessage(null);
    };
    const handleInstalled = () => {
      setInstalled(true);
      setShowGuide(false);
      setInstallEvent(null);
      setInstallMessage(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);

    let dismissedAt = 0;
    try {
      dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || 0);
    } catch {
      // Ignore unavailable storage.
    }
    const recentlyDismissed = dismissedAt > 0 && Date.now() - dismissedAt < DISMISS_FOR_DAYS * 86400000;
    const timer = window.setTimeout(() => {
      if (!recentlyDismissed && !isStandalone()) setShowGuide(true);
    }, 9000);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  return (
    <>
      <Button
        type="button"
        variant={prominent ? "gold" : "outline"}
        size="sm"
        className={prominent
          ? "h-9 rounded-full px-4 text-xs font-semibold shadow-md shadow-gold/20 ring-1 ring-gold/40 ring-offset-1 ring-offset-background animate-pulse"
          : "rounded-full border-gold/60 text-primary hover:bg-accent"}
        onClick={openInstall}
        disabled={installed || installing}
        aria-label={installed ? "App already installed" : "Install Concept Cleaning app"}
      >
        {installing ? <LoaderCircle className="w-4 h-4 mr-1.5 animate-spin" /> : <Download className={`w-3.5 h-3.5 mr-1.5 ${prominent && !installed ? "animate-bounce" : ""}`} />}
        {installed ? "App Installed" : installing ? "Installing…" : "Install App"}
      </Button>

      {showGuide && !installed && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/45 p-4" role="dialog" aria-modal="true" aria-labelledby="install-app-title">
          <div className="relative w-full max-w-md rounded-3xl bg-background p-6 shadow-2xl border border-border">
            <button type="button" onClick={dismissGuide} className="absolute right-4 top-4 rounded-full p-2 text-muted-foreground hover:bg-muted" aria-label="Close installation prompt">
              <X className="h-5 w-5" />
            </button>
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-gold">
              <Download className="h-7 w-7" />
            </div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-gold-dark">Concept Cleaning Services</p>
            <h2 id="install-app-title" className="font-display text-2xl font-semibold text-primary">Take us with you</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Install our app for quick access to bookings, quotations and your customer portal, right from your home screen.
            </p>
            {isIOS ? (
              <div className="mt-5 rounded-2xl bg-muted p-4 text-sm leading-6 text-foreground">
                <p className="font-semibold">Install on iPhone or iPad</p>
                <p className="mt-2 flex items-center gap-2">1. Tap the <Share className="inline h-4 w-4" /> Share button in Safari.</p>
                <p className="mt-1">2. Choose <strong>Add to Home Screen</strong>.</p>
                <p className="mt-1">3. Tap <strong>Add</strong> to finish.</p>
              </div>
            ) : (
              <div className="mt-5 rounded-2xl bg-muted p-4 text-sm leading-6 text-foreground">
                <p className="font-semibold">Install on your Android device</p>
                {installEvent ? (
                  <p className="mt-1">Tap Install App below and confirm the browser prompt.</p>
                ) : (
                  <>
                    <p className="mt-1">Open this website directly in Google Chrome. Tap the browser menu (⋮), then choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p>
                    <p className="mt-2 text-xs text-muted-foreground">If you are viewing this page inside another app, first open it in Chrome.</p>
                  </>
                )}
              </div>
            )}
            {installMessage && (
              <p role="status" aria-live="polite" className="mt-3 rounded-xl border border-gold/40 bg-gold/10 p-3 text-sm leading-5 text-foreground">
                {installMessage}
              </p>
            )}
            <div className="mt-5 flex gap-3">
              {!isIOS && installEvent && (
                <Button className="flex-1 rounded-full" onClick={openInstall} disabled={installing}>
                  {installing ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                  {installing ? "Installing…" : "Install App"}
                </Button>
              )}
              <Button variant="outline" className="flex-1 rounded-full" onClick={dismissGuide}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default InstallApp;
