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

  // Lock the profile only after the required details have been saved to the database.
  const isProfileComplete = Boolean(
    profile?.full_name?.trim() &&
    profile?.phone?.trim() &&
    profile?.address?.trim() &&
    profile?.county?.trim()
  );

  useEffect(() => {
    if (profile) setForm({
      full_name: profile.full_name ?? "",
      phone: profile.phone ?? "",
      address: profile.address ?? "",
      county: profile.county ?? "",
      notes: (profile as any).notes ?? "",
    });
  }, [profile]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || isProfileComplete) return;
    setSaving(true);
    const { error } = await supabase.from("profiles").update(form).eq("user_id", user.id);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    await refreshProfile();
    toast.success("Profile updated");
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="font-display text-2xl font-bold text-primary">Account Settings</h1>
      <form onSubmit={save} className="bg-card border border-border rounded-2xl p-6 space-y-4">
        {isProfileComplete && (
          <div className="rounded-xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
            Your profile is complete. Your details are now locked and can no longer be edited.
          </div>
        )}
        <div>
          <label className="text-xs uppercase tracking-widest text-muted-foreground">Email</label>
          <Input value={user?.email ?? ""} disabled className="mt-1" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs uppercase tracking-widest text-muted-foreground">Full name</label>
            <Input value={form.full_name} disabled={isProfileComplete} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="mt-1" />
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-muted-foreground">Phone</label>
            <Input value={form.phone} disabled={isProfileComplete} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1" />
          </div>
        </div>
        <div>
          <label className="text-xs uppercase tracking-widest text-muted-foreground">Address</label>
          <Input value={form.address} disabled={isProfileComplete} onChange={(e) => setForm({ ...form, address: e.target.value })} className="mt-1" />
        </div>
        <div>
          <label className="text-xs uppercase tracking-widest text-muted-foreground">County</label>
          <Input value={form.county} disabled={isProfileComplete} onChange={(e) => setForm({ ...form, county: e.target.value })} className="mt-1" />
        </div>
        <div>
          <label className="text-xs uppercase tracking-widest text-muted-foreground">Notes</label>
          <Textarea value={form.notes} disabled={isProfileComplete} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="mt-1" rows={3} />
        </div>
        {!isProfileComplete && (
          <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save changes"}</Button>
        )}
      </form>
    </div>
  );
};

export default PortalProfile;
