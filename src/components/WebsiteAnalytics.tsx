import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

const CONSENT_KEY = "cc_analytics_consent";
const VISITOR_KEY = "cc_website_visitor_id";

function getVisitorId() {
  let visitorId = window.localStorage.getItem(VISITOR_KEY);
  if (!visitorId) {
    visitorId = typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
          const random = Math.random() * 16 | 0;
          return (char === "x" ? random : (random & 0x3 | 0x8)).toString(16);
        });
    window.localStorage.setItem(VISITOR_KEY, visitorId);
  }
  return visitorId;
}

function getDeviceType(): "mobile" | "tablet" | "desktop" | "unknown" {
  const ua = navigator.userAgent || "";
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua)) return "tablet";
  if (/Mobi|Android|iPhone|iPod/i.test(ua)) return "mobile";
  if (ua) return "desktop";
  return "unknown";
}

export function WebsiteAnalytics() {
  const location = useLocation();
  const { user } = useAuth();
  const lastTracked = useRef("");
  
  useEffect(() => {
    const path = location.pathname;
    if (path.startsWith("/admin") || path.startsWith("/portal") || path === "/auth") return;
    if (window.localStorage.getItem(CONSENT_KEY) !== "accepted") return;

    const pageKey = `${path}:${user?.id ?? "anonymous"}`;
    if (lastTracked.current === pageKey) return;
    lastTracked.current = pageKey;

    const recordPageView = async () => {
      try {
        const visitorId = getVisitorId();
        const referrerHost = document.referrer
          ? new URL(document.referrer).hostname.slice(0, 255)
          : null;
        const params = new URLSearchParams(location.search);
        const source = (params.get("utm_source") || referrerHost || "direct").slice(0, 120);
        const { error } = await (supabase as any).from("website_analytics_events").insert({
          visitor_id: visitorId,
          user_id: user?.id ?? null,
          page_path: path.slice(0, 500),
          referrer_host: referrerHost,
          device_type: getDeviceType(),
          source,
        });
        if (error) console.warn("Website analytics event could not be recorded.");
      } catch {
        // Analytics must never interfere with website navigation.
      }
    };
    void recordPageView();
  }, [location.pathname, location.search, user?.id]);

  return null;
}

export function AnalyticsConsentBanner() {
  const location = useLocation();
  const [choice, setChoice] = useState<"pending" | "accepted" | "rejected">("pending");

  useEffect(() => {
    const saved = window.localStorage.getItem(CONSENT_KEY);
    if (saved === "accepted" || saved === "rejected") setChoice(saved);
  }, []);

  const choose = (value: "accepted" | "rejected") => {
    window.localStorage.setItem(CONSENT_KEY, value);
    setChoice(value);
  };

  if (choice !== "pending" || location.pathname.startsWith("/admin") || location.pathname.startsWith("/portal") || location.pathname === "/auth") return null;

  return (
    <aside
      role="dialog"
      aria-label="Optional website analytics consent"
      className="fixed inset-x-3 bottom-3 z-[100] mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-4 shadow-2xl sm:inset-x-5 sm:bottom-5 sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900">Your privacy matters</p>
          <p className="mt-1 text-xs leading-5 text-slate-600">
            Allow optional, privacy-conscious analytics to help us understand which pages are useful.
            If you are signed in, page views may be linked to your customer account. We do not store IP addresses or payment details through analytics.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={() => choose("rejected")}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Reject optional
          </button>
          <button
            type="button"
            onClick={() => choose("accepted")}
            className="rounded-lg bg-[#0B3D91] px-3 py-2 text-xs font-semibold text-white hover:bg-[#092f70]"
          >
            Accept analytics
          </button>
        </div>
      </div>
    </aside>
  );
}
