import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

const AdminSettings = () => {
  const [settings, setSettings] = useState({
    businessName: "Concept Cleaning Services",
    phone: "+254796563741",
    currency: "KES",
    dateFormat: "DD/MM/YYYY",
  });

  const handleSave = () => {
    toast.success("Settings saved!");
  };

  return (
    <div className="space-y-6 max-w-lg">
      <h2 className="text-lg font-bold">Settings</h2>

      <div className="bg-card border border-border rounded-xl p-5 space-y-5">
        <div>
          <label className="text-sm font-medium mb-1.5 block">Business Name</label>
          <Input
            value={settings.businessName}
            onChange={(e) => setSettings({ ...settings, businessName: e.target.value })}
          />
        </div>
        <div>
          <label className="text-sm font-medium mb-1.5 block">Phone Number</label>
          <Input
            value={settings.phone}
            onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
          />
        </div>
        <div>
          <label className="text-sm font-medium mb-1.5 block">Currency</label>
          <Input
            value={settings.currency}
            onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
          />
        </div>
        <div>
          <label className="text-sm font-medium mb-1.5 block">Date Format</label>
          <Input
            value={settings.dateFormat}
            onChange={(e) => setSettings({ ...settings, dateFormat: e.target.value })}
          />
        </div>
        <div>
          <label className="text-sm font-medium mb-1.5 block">Logo</label>
          <div className="border-2 border-dashed border-border rounded-xl p-8 text-center text-muted-foreground text-sm">
            Logo upload will be available with Cloud storage
          </div>
        </div>
        <Button onClick={handleSave}>Save Settings</Button>
      </div>
    </div>
  );
};

export default AdminSettings;
