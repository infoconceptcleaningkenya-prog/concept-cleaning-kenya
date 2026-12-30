import { Sparkles } from "lucide-react";

type WebsiteLoadingScreenProps = {
  label?: string;
  compact?: boolean;
};

export default function WebsiteLoadingScreen({
  label = "Loading…",
  compact = false,
}: WebsiteLoadingScreenProps) {
  return (
    <div
      className={`site-loading-screen${compact ? " site-loading-screen--compact" : ""}`}
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <div className="site-loading-content">
        <div className="site-loading-mark" aria-hidden="true">
          <Sparkles size={22} strokeWidth={1.6} />
        </div>
        <div className="site-loading-wordmark">Concept Cleaning Services</div>
        <div className="site-loading-label">{label}</div>
        <div className="site-loading-track" aria-hidden="true" />
      </div>
    </div>
  );
}
