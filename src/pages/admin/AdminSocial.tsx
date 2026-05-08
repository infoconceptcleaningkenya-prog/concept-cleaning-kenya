import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Facebook, Instagram, CheckCircle2, XCircle, Loader2 } from "lucide-react";

const KEYS = [
  "fb_page_url",
  "fb_page_id",
  "fb_access_token",
  "ig_business_url",
  "ig_business_account_id",
  "ig_access_token",
  "social_autoshare_enabled",
  "social_autoshare_platforms",
];

const defaults: Record<string, string> = {
  fb_page_url: "",
  fb_page_id: "",
  fb_access_token: "",
  ig_business_url: "",
  ig_business_account_id: "",
  ig_access_token: "",
  social_autoshare_enabled: "false",
  social_autoshare_platforms: "both",
};

const AdminSocial = () => {
  const [s, setS] = useState<Record<string, string>>(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);

  useEffect(() => {
    supabase
      .from("admin_settings")
      .select("key,value")
      .in("key", KEYS)
      .then(({ data }) => {
        const next = { ...defaults };
        (data ?? []).forEach((r: any) => (next[r.key] = r.value));
        setS(next);
        setLoading(false);
      });
  }, []);

  const set = (k: string, v: string) => setS((p) => ({ ...p, [k]: v }));

  const save = async () => {
    setSaving(true);
    try {
      for (const key of KEYS) {
        const value = s[key] ?? "";
        const { data: existing } = await supabase
          .from("admin_settings")
          .select("id")
          .eq("key", key)
          .maybeSingle();
        if (existing) {
          await supabase
            .from("admin_settings")
            .update({ value, updated_at: new Date().toISOString() })
            .eq("key", key);
        } else {
          await supabase.from("admin_settings").insert({ key, value });
        }
      }
      toast.success("Social media settings saved");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const testConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      // ensure latest settings persisted before test
      await save();
      const { data, error } = await supabase.functions.invoke("social-share", {
        body: { action: "test" },
      });
      if (error) throw error;
      setTestResult(data);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setTesting(false);
    }
  };

  const disconnect = (kind: "fb" | "ig") => {
    if (kind === "fb") {
      set("fb_page_url", "");
      set("fb_page_id", "");
      set("fb_access_token", "");
    } else {
      set("ig_business_url", "");
      set("ig_business_account_id", "");
      set("ig_access_token", "");
    }
    toast.success("Cleared. Click Save to apply.");
  };

  if (loading) return <p className="text-sm text-muted-foreground">Loading…</p>;

  const fbConnected = !!(s.fb_page_id && s.fb_access_token);
  const igConnected = !!(s.ig_business_account_id && (s.ig_access_token || s.fb_access_token));

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-xl font-bold">Social Media Integration</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Connect Facebook Page and Instagram Business account to auto-share blog posts.
        </p>
      </div>

      {/* Auto-share controls */}
      <div className="bg-card border border-border rounded-xl p-5 space-y-4">
        <h3 className="font-semibold text-sm">Auto-Share Settings</h3>
        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={s.social_autoshare_enabled === "true"}
            onChange={(e) => set("social_autoshare_enabled", e.target.checked ? "true" : "false")}
          />
          Auto-share when a blog post is published
        </label>
        <div>
          <Label className="text-sm">Default platforms</Label>
          <select
            className="mt-1 w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
            value={s.social_autoshare_platforms}
            onChange={(e) => set("social_autoshare_platforms", e.target.value)}
          >
            <option value="both">Both Facebook & Instagram</option>
            <option value="facebook">Facebook only</option>
            <option value="instagram">Instagram only</option>
          </select>
        </div>
      </div>

      {/* Facebook */}
      <div className="bg-card border border-border rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-sm flex items-center gap-2">
            <Facebook className="w-4 h-4" /> Facebook Page
          </h3>
          <span className={`text-xs flex items-center gap-1 ${fbConnected ? "text-primary" : "text-muted-foreground"}`}>
            {fbConnected ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
            {fbConnected ? "Connected" : "Not connected"}
          </span>
        </div>
        <div>
          <Label className="text-sm">Page URL</Label>
          <Input value={s.fb_page_url} onChange={(e) => set("fb_page_url", e.target.value)} placeholder="https://facebook.com/yourpage" />
        </div>
        <div>
          <Label className="text-sm">Page ID</Label>
          <Input value={s.fb_page_id} onChange={(e) => set("fb_page_id", e.target.value)} placeholder="1234567890" />
        </div>
        <div>
          <Label className="text-sm">Page Access Token</Label>
          <Input
            type="password"
            value={s.fb_access_token}
            onChange={(e) => set("fb_access_token", e.target.value)}
            placeholder="EAAB..."
          />
        </div>
        {fbConnected && (
          <Button variant="outline" size="sm" onClick={() => disconnect("fb")}>
            Disconnect Facebook
          </Button>
        )}
      </div>

      {/* Instagram */}
      <div className="bg-card border border-border rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-sm flex items-center gap-2">
            <Instagram className="w-4 h-4" /> Instagram Business Account
          </h3>
          <span className={`text-xs flex items-center gap-1 ${igConnected ? "text-primary" : "text-muted-foreground"}`}>
            {igConnected ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
            {igConnected ? "Connected" : "Not connected"}
          </span>
        </div>
        <div>
          <Label className="text-sm">Profile URL</Label>
          <Input value={s.ig_business_url} onChange={(e) => set("ig_business_url", e.target.value)} placeholder="https://instagram.com/yourbusiness" />
        </div>
        <div>
          <Label className="text-sm">Business Account ID</Label>
          <Input value={s.ig_business_account_id} onChange={(e) => set("ig_business_account_id", e.target.value)} placeholder="17841..." />
        </div>
        <div>
          <Label className="text-sm">Access Token (leave blank to reuse Facebook token)</Label>
          <Input
            type="password"
            value={s.ig_access_token}
            onChange={(e) => set("ig_access_token", e.target.value)}
            placeholder="EAAB..."
          />
        </div>
        {igConnected && (
          <Button variant="outline" size="sm" onClick={() => disconnect("ig")}>
            Disconnect Instagram
          </Button>
        )}
      </div>

      <div className="flex gap-3 flex-wrap">
        <Button onClick={save} disabled={saving}>
          {saving ? "Saving…" : "Save Settings"}
        </Button>
        <Button variant="outline" onClick={testConnection} disabled={testing}>
          {testing ? <><Loader2 className="w-4 h-4 mr-1 animate-spin" /> Testing…</> : "Test Connection"}
        </Button>
      </div>

      {testResult && (
        <div className="bg-muted rounded-lg p-4 text-xs space-y-2">
          <p className="font-semibold">Test result</p>
          <pre className="overflow-x-auto whitespace-pre-wrap">{JSON.stringify(testResult, null, 2)}</pre>
        </div>
      )}

      <div className="text-xs text-muted-foreground bg-muted/50 rounded-lg p-4 space-y-1">
        <p className="font-semibold text-foreground">How to get these credentials</p>
        <p>1. Create a Facebook App at developers.facebook.com.</p>
        <p>2. Add your Facebook Page and generate a long-lived <strong>Page Access Token</strong> with <code>pages_manage_posts</code>, <code>pages_read_engagement</code>, <code>instagram_basic</code> and <code>instagram_content_publish</code>.</p>
        <p>3. Find your Page ID in About → Page Transparency.</p>
        <p>4. For Instagram, link your Business account to the Page and use the IG Business Account ID from Graph API Explorer.</p>
      </div>
    </div>
  );
};

export default AdminSocial;
