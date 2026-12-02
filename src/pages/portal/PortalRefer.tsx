import { useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Copy, Share2, MessageCircle, Check } from "lucide-react";
import { toast } from "sonner";

const PortalRefer = () => {
  const { profile } = useAuth();
  const [copied, setCopied] = useState(false);
  const code = profile?.referral_code?.trim() ?? "";
  const link = useMemo(() => {
    if (!code) return "";
    const url = new URL("/auth", window.location.origin);
    url.searchParams.set("mode", "signup");
    url.searchParams.set("ref", code);
    return url.toString();
  }, [code]);

  const message = link
    ? `I'd like to invite you to Concept Cleaning Services. Create your customer account using my referral link: ${link}. Once you complete and pay for your first qualifying service, you'll receive 250 loyalty points and I'll receive 500 points.`
    : "";

  const copy = async (value: string) => {
    if (!value) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        const field = document.createElement("textarea");
        field.value = value;
        field.style.position = "fixed";
        field.style.opacity = "0";
        document.body.appendChild(field);
        field.select();
        const copied = document.execCommand("copy");
        field.remove();
        if (!copied) throw new Error("Copy was not available");
      }
      setCopied(true);
      toast.success("Referral link copied");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy automatically. Please select and copy the link.");
    }
  };

  const share = async () => {
    if (!link) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Concept Cleaning Services", text: message, url: link });
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          toast.error("Sharing was not completed. You can copy the link instead.");
        }
      }
      return;
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  };

  const shareWhatsApp = () => {
    if (!link) return;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-primary">Refer & Earn</h1>
        <p className="text-sm text-muted-foreground max-w-lg mt-2">
          Invite friends to experience Concept Cleaning. When a referred customer completes and pays for their first qualifying service, both of you earn loyalty points.
        </p>
      </div>

      <div className="bg-card border border-border rounded-2xl p-5 sm:p-6 space-y-5">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Your Referral Code</p>
          <div className="flex items-center gap-2">
            <code className="min-w-0 flex-1 font-mono text-lg font-bold text-primary bg-cream rounded-xl px-4 py-3 break-all">
              {code || "Preparing your referral code…"}
            </code>
            <Button type="button" variant="outline" size="icon" disabled={!code} aria-label="Copy referral code" onClick={() => copy(code)}>
              <Copy className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Your Personal Referral Link</p>
          <div className="flex items-center gap-2">
            <code className="min-w-0 flex-1 text-xs break-all bg-cream rounded-xl px-4 py-3">
              {link || "Your personal link will appear here once your account code is ready."}
            </code>
            <Button type="button" variant="outline" size="icon" disabled={!link} aria-label="Copy referral link" onClick={() => copy(link)}>
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Button type="button" className="w-full rounded-full" disabled={!link} onClick={share}>
            <Share2 className="w-4 h-4 mr-2" /> Share Referral
          </Button>
          <Button type="button" variant="outline" className="w-full rounded-full" disabled={!link} onClick={shareWhatsApp}>
            <MessageCircle className="w-4 h-4 mr-2" /> Share on WhatsApp
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="text-sm font-semibold text-primary">Your reward</p>
          <p className="font-display text-3xl font-bold text-primary mt-2">500 points</p>
          <p className="text-xs text-muted-foreground mt-1">Earned after your referred friend completes and pays for their first qualifying service.</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="text-sm font-semibold text-primary">Your friend's reward</p>
          <p className="font-display text-3xl font-bold text-primary mt-2">250 points</p>
          <p className="text-xs text-muted-foreground mt-1">Awarded to the new customer after their first qualifying service is completed and paid.</p>
        </div>
      </div>
    </div>
  );
};

export default PortalRefer;
