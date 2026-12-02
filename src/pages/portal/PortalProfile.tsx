import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const PortalProfile = () => {
  const { profile, user, refreshProfile } = useAuth();
  const [form, setForm] = useState({ full_name: "", phone: "", address: "", county: "", notes: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) setForm({
      full_name: profile.full_name ?? "",
      phone: profile.phone ?? "",
      address: profile.address ?? "",
      county: profile.county ?? "",
      notes: profile.notes ?? "",
    });
  }, [profile]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!form.phone.trim()) {
      toast.error("Please add a phone number so we can link your account to our customer records.");
      return;
    }

    setSaving(true);
    try {
      // Upsert is required for first-time Google OAuth customers, who may not
      // have a website profile row until they complete these account details.
      const { error } = await supabase
        .from("website_customer_profiles")
        .upsert({
          user_id: user.id,
          email: user.email ?? null,
          full_name: form.full_name.trim(),
          phone: form.phone.trim(),
          address: form.address.trim() || null,
          county: form.county.trim() || null,
          notes: form.notes.trim() || null,
          updated_at: new Date().toISOString(),
        }, { onConflict: "user_id" });
      if (error) throw error;

      // The database insert/update trigger synchronizes these details to CRM
      // and creates the CRM link when a Google customer adds a phone.
      await refreshProfile();
      const { data: crmClient, error: crmError } = await supabase
        .from("clients")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (crmError || !crmClient) {
        toast.warning("Profile saved. Your customer record could not be linked yet; please contact our team if this continues.");
      } else {
        toast.success("Profile updated");
      }
    } catch (err: any) {
      toast.error(err?.message ?? "Unable to update your profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="font-display text-2xl font-bold text-primary">Account Settings</h1>
      <form onSubmit={save} className="bg-card border border-border rounded-2xl p-6 space-y-4">
        <div>
          <label className="text-xs uppercase tracking-widest text-muted-foreground">Email</label>
          <Input value={user?.email ?? ""} disabled className="mt-1" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs uppercase tracking-widest text-muted-foreground">Full name</label>
            <Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="mt-1" />
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-muted-foreground">Phone</label>
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1" required />
          </div>
        </div>
        <div>
          <label className="text-xs uppercase tracking-widest text-muted-foreground">Address</label>
          <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="mt-1" />
        </div>
        <div>
          <label className="text-xs uppercase tracking-widest text-muted-foreground">County</label>
          <Input value={form.county} onChange={(e) => setForm({ ...form, county: e.target.value })} className="mt-1" />
        </div>
        <div>
          <label className="text-xs uppercase tracking-widest text-muted-foreground">Notes</label>
          <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="mt-1" rows={3} />
        </div>
        <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save changes"}</Button>
      </form>
    </div>
  );
};

export default PortalProfile;
