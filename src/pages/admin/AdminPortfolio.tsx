import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Edit2 } from "lucide-react";
import { services } from "@/data/services";
import { samplePortfolio, PortfolioItem } from "@/data/portfolio";
import { toast } from "sonner";

const AdminPortfolio = () => {
  const [items, setItems] = useState<PortfolioItem[]>(samplePortfolio);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", category: "", beforeImage: "", afterImage: "" });

  const handleAdd = () => {
    if (!form.title || !form.category) {
      toast.error("Please fill in required fields");
      return;
    }
    const newItem: PortfolioItem = {
      id: Date.now().toString(),
      ...form,
      date: new Date().toISOString().split("T")[0],
    };
    setItems([newItem, ...items]);
    setForm({ title: "", description: "", category: "", beforeImage: "", afterImage: "" });
    setShowForm(false);
    toast.success("Portfolio item added!");
  };

  const handleDelete = (id: string) => {
    setItems(items.filter((i) => i.id !== id));
    toast.success("Item deleted");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Portfolio</h2>
        <Button size="sm" onClick={() => setShowForm(!showForm)}>
          <Plus className="w-4 h-4 mr-1" /> Add Post
        </Button>
      </div>

      {showForm && (
        <div className="bg-card border border-border rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1.5 block">Title *</label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Project title" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Category *</label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {services.map((s) => <SelectItem key={s.id} value={s.category}>{s.category}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block">Description</label>
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe the work..." rows={2} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1.5 block">Before Image URL</label>
              <Input value={form.beforeImage} onChange={(e) => setForm({ ...form, beforeImage: e.target.value })} placeholder="https://..." />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">After Image URL</label>
              <Input value={form.afterImage} onChange={(e) => setForm({ ...form, afterImage: e.target.value })} placeholder="https://..." />
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleAdd}>Save</Button>
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
          </div>
        </div>
      )}

      <div className="bg-card border border-border rounded-xl divide-y divide-border">
        {items.map((item) => (
          <div key={item.id} className="p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              {item.afterImage && (
                <img src={item.afterImage} alt="" className="w-12 h-12 rounded-lg object-cover shrink-0" />
              )}
              <div className="min-w-0">
                <p className="font-medium text-sm truncate">{item.title}</p>
                <p className="text-xs text-muted-foreground">{item.category} · {item.date}</p>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={() => handleDelete(item.id)} className="text-destructive shrink-0">
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminPortfolio;
