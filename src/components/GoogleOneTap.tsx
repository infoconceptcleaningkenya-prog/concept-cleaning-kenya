import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (options: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
            context?: "signin" | "signup" | "use";
            use_fedcm_for_prompt?: boolean;
          }) => void;
          prompt: (listener?: (notification: {
            isDismissedMoment: () => boolean;
            isNotDisplayed: () => boolean;
          }) => void) => void;
          cancel: () => void;
        };
      };
    };
  }
}

const SCRIPT_ID = "google-identity-services";
const DISMISSED_KEY = "concept-google-one-tap-dismissed";

const GoogleOneTap = () => {
  const { user } = useAuth();
  const initializedClientId = useRef<string | null>(null);
  const signingIn = useRef(false);

  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
    if (user) {
      window.google?.accounts?.id?.cancel();
      initializedClientId.current = null;
      return;
    }
    if (!clientId || initializedClientId.current === clientId) return;

    try {
      if (sessionStorage.getItem(DISMISSED_KEY) === "1") return;
    } catch {
      // Storage can be unavailable in privacy-restricted browsers; One Tap can still work.
    }

    let cancelled = false;

    const initialize = () => {
      const googleId = window.google?.accounts?.id;
      if (cancelled || !googleId || initializedClientId.current === clientId) return;

      initializedClientId.current = clientId;
      googleId.initialize({
        client_id: clientId,
        auto_select: false,
        cancel_on_tap_outside: true,
        context: "signin",
        use_fedcm_for_prompt: true,
        callback: async ({ credential }) => {
          if (!credential || signingIn.current) return;
          signingIn.current = true;
          try {
            const { error } = await supabase.auth.signInWithIdToken({
              provider: "google",
              token: credential,
            });
            if (error) {
              toast.error("Google sign-in couldn't be completed. Please try again.");
              console.error("Google One Tap sign-in failed:", error.message);
            }
          } catch (error) {
            toast.error("Google sign-in couldn't be completed. Please try again.");
            console.error("Google One Tap sign-in failed:", error);
          } finally {
            signingIn.current = false;
          }
        },
      });

      googleId.prompt((notification) => {
        if (notification.isDismissedMoment()) {
          try {
            sessionStorage.setItem(DISMISSED_KEY, "1");
          } catch {
            // Google also applies its own prompt cooldown.
          }
        }
      });
    };

    if (window.google?.accounts?.id) {
      initialize();
    } else {
      let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement("script");
        script.id = SCRIPT_ID;
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", initialize);
    }

    return () => {
      cancelled = true;
      document.getElementById(SCRIPT_ID)?.removeEventListener("load", initialize);
    };
  }, [user]);

  return null;
};

export default GoogleOneTap;
