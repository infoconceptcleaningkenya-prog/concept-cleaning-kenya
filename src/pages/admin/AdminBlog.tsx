import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Save, X, Upload, Eye, EyeOff, Share2, Loader2 } from "lucide-react";
import { slugify } from "@/lib/slug";
import { buildSocialCaption, buildHashtags, BLOG_CATEGORIES } from "@/lib/social";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  featured_image_url: string | null;
  publish_date: string;
  is_published: boolean;
  meta_title: string | null;
  meta_description: string | null;
  keywords: string | null;
  category: string | null;
}

const empty: Omit<BlogPost, "id"> = {
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  featured_image_url: "",
  publish_date: new Date().toISOString().slice(0, 10),
  is_published: false,
  meta_title: "",
  meta_description: "",
  keywords: "",
  category: "Cleaning Tips",
};

const AdminBlog = () => {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [editing, setEditing] = useState<BlogPost | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [shareTarget, setShareTarget] = useState<BlogPost | null>(null);
  const [shareCaption, setShareCaption] = useState("");
  const [shareHashtags, setShareHashtags] = useState("");
  const [sharePlatform, setSharePlatform] = useState<"facebook" | "instagram" | "both">("both");
  const [sharing, setSharing] = useState(false);
  const { toast } = useToast();

  const load = () => {
    supabase
      .from("blog_posts")
      .select("*")
      .order("publish_date", { ascending: false })
      .then(({ data }) => setPosts((data as BlogPost[]) ?? []));
  };

  useEffect(load, []);

  const handleUpload = async (file: File) => {
    if (!editing) return;
    setUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from("blog").upload(path, file, {
        cacheControl: "3600",
        upsert: false,
      });
      if (error) throw error;
      const { data } = supabase.storage.from("blog").getPublicUrl(path);
      setEditing({ ...editing, featured_image_url: data.publicUrl });
      toast({ title: "Image uploaded" });
    } catch (e: any) {
      toast({ title: "Upload failed", description: e.message, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (!editing) return;
    if (!editing.title.trim()) {
      toast({ title: "Title required", variant: "destructive" });
      return;
    }
    const slug = (editing.slug || slugify(editing.title)).trim();
    const payload = {
      title: editing.title,
      slug,
      excerpt: editing.excerpt || null,
      content: editing.content,
      featured_image_url: editing.featured_image_url || null,
      publish_date: editing.publish_date,
      is_published: editing.is_published,
      meta_title: editing.meta_title || null,
      meta_description: editing.meta_description || null,
      keywords: editing.keywords || null,
      category: editing.category || null,
      updated_at: new Date().toISOString(),
    };

    const { error } = isNew
      ? await supabase.from("blog_posts").insert(payload)
      : await supabase.from("blog_posts").update(payload).eq("id", editing.id);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: isNew ? "Post created" : "Post updated" });
    const justPublished = editing.is_published && (isNew || true);
    const savedPost = { ...editing, slug } as BlogPost;
    setEditing(null);
    setIsNew(false);
    load();
    if (justPublished && editing.is_published) {
      await maybeAutoShare(savedPost);
    }
  };

  const maybeAutoShare = async (p: BlogPost) => {
    const { data } = await supabase
      .from("admin_settings")
      .select("key,value")
      .in("key", ["social_autoshare_enabled", "social_autoshare_platforms"]);
    const map: Record<string, string> = {};
    (data ?? []).forEach((r: any) => (map[r.key] = r.value));
    if (map.social_autoshare_enabled !== "true") return;
    const platform = (map.social_autoshare_platforms || "both") as "facebook" | "instagram" | "both";
    const caption = buildSocialCaption(p.title, p.excerpt, p.slug);
    const hashtags = buildHashtags({ title: p.title, category: p.category, keywords: p.keywords });
    const fullCaption = `${caption}\n\n${hashtags}`;
    const { data: res, error } = await supabase.functions.invoke("social-share", {
      body: { action: "share", platform, caption: fullCaption, imageUrl: p.featured_image_url, link: `${window.location.origin}/blog/${p.slug}` },
    });
    if (error || (res && res.success === false)) {
      toast({ title: "Auto-share failed", description: error?.message || res?.error, variant: "destructive" });
    } else {
      toast({ title: "Shared to social media" });
    }
  };

  const openShare = (p: BlogPost) => {
    setShareTarget(p);
    setShareCaption(buildSocialCaption(p.title, p.excerpt, p.slug));
    setShareHashtags(buildHashtags({ title: p.title, category: p.category, keywords: p.keywords }));
    setSharePlatform("both");
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: `${label} copied` });
    } catch {
      toast({ title: "Copy failed", variant: "destructive" });
    }
  };

  const doShare = async () => {
    if (!shareTarget) return;
    setSharing(true);
    try {
      const fullCaption = shareHashtags.trim()
        ? `${shareCaption}\n\n${shareHashtags}`
        : shareCaption;
      const { data, error } = await supabase.functions.invoke("social-share", {
        body: {
          action: "share",
          platform: sharePlatform,
          caption: fullCaption,
          imageUrl: shareTarget.featured_image_url,
          link: `${window.location.origin}/blog/${shareTarget.slug}`,
        },
      });
      if (error) throw error;
      if (data?.success === false) throw new Error(data.error);
      toast({ title: "Shared successfully" });
      setShareTarget(null);
    } catch (e: any) {
      toast({ title: "Share failed", description: e.message, variant: "destructive" });
    } finally {
      setSharing(false);
    }
  };

  const togglePublish = async (p: BlogPost) => {
    const newVal = !p.is_published;
    await supabase.from("blog_posts").update({ is_published: newVal }).eq("id", p.id);
    toast({ title: newVal ? "Published" : "Unpublished" });
    load();
    if (newVal) await maybeAutoShare(p);
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this blog post?")) return;
    await supabase.from("blog_posts").delete().eq("id", id);
    toast({ title: "Post deleted" });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Blog Posts</h2>
        <Button
          size="sm"
          onClick={() => {
            setEditing({ id: "", ...empty } as BlogPost);
            setIsNew(true);
          }}
        >
          <Plus className="w-4 h-4 mr-1" /> New Post
        </Button>
      </div>

      {editing && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">{isNew ? "New Blog Post" : "Edit Post"}</CardTitle>
            <button onClick={() => { setEditing(null); setIsNew(false); }} className="p-1 rounded hover:bg-muted">
              <X className="w-4 h-4" />
            </button>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input
              placeholder="Title"
              value={editing.title}
              onChange={(e) => setEditing({ ...editing, title: e.target.value, slug: isNew && !editing.slug ? slugify(e.target.value) : editing.slug })}
            />
            <Input
              placeholder="URL slug (e.g. sofa-cleaning-tips-nairobi)"
              value={editing.slug}
              onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
            />
            <div>
              <p className="text-xs text-muted-foreground mb-1">Category</p>
              <select
                className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                value={editing.category ?? ""}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
              >
                <option value="">— None —</option>
                {BLOG_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <Textarea
              placeholder="Short excerpt / summary (shown on cards)"
              value={editing.excerpt ?? ""}
              onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
              rows={2}
            />
            <Textarea
              placeholder="Full article content"
              value={editing.content}
              onChange={(e) => setEditing({ ...editing, content: e.target.value })}
              rows={10}
            />

            <div className="space-y-2">
              <p className="text-sm font-medium">Featured Image</p>
              {editing.featured_image_url && (
                <img src={editing.featured_image_url} alt="" className="w-full max-w-sm rounded-lg aspect-[16/9] object-cover" />
              )}
              <div className="flex gap-2 items-center flex-wrap">
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-input bg-background hover:bg-accent text-sm cursor-pointer">
                  <Upload className="w-4 h-4" />
                  {uploading ? "Uploading..." : "Upload Image"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploading}
                    onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])}
                  />
                </label>
                <Input
                  placeholder="Or paste image URL"
                  value={editing.featured_image_url ?? ""}
                  onChange={(e) => setEditing({ ...editing, featured_image_url: e.target.value })}
                  className="flex-1 min-w-[200px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Publish date</p>
                <Input
                  type="date"
                  value={editing.publish_date}
                  onChange={(e) => setEditing({ ...editing, publish_date: e.target.value })}
                />
              </div>
              <label className="flex items-center gap-2 text-sm pt-6">
                <input
                  type="checkbox"
                  checked={editing.is_published}
                  onChange={(e) => setEditing({ ...editing, is_published: e.target.checked })}
                />
                Published
              </label>
            </div>

            <div className="pt-3 border-t border-border space-y-3">
              <p className="text-sm font-medium">SEO</p>
              <Input
                placeholder="SEO title"
                value={editing.meta_title ?? ""}
                onChange={(e) => setEditing({ ...editing, meta_title: e.target.value })}
              />
              <Textarea
                placeholder="Meta description"
                value={editing.meta_description ?? ""}
                onChange={(e) => setEditing({ ...editing, meta_description: e.target.value })}
                rows={2}
              />
              <Input
                placeholder="Keywords (comma-separated)"
                value={editing.keywords ?? ""}
                onChange={(e) => setEditing({ ...editing, keywords: e.target.value })}
              />
            </div>

            <Button onClick={save}>
              <Save className="w-4 h-4 mr-1" /> Save
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        {posts.map((p) => (
          <div key={p.id} className="flex items-center gap-3 p-3 rounded-lg border border-border bg-card">
            <div className="w-14 h-14 rounded bg-muted overflow-hidden flex-shrink-0">
              {p.featured_image_url && <img src={p.featured_image_url} alt="" className="w-full h-full object-cover" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm truncate">{p.title}</p>
              <p className="text-xs text-muted-foreground">
                /{p.slug} • {new Date(p.publish_date).toLocaleDateString()} •{" "}
                <span className={p.is_published ? "text-primary" : "text-muted-foreground"}>
                  {p.is_published ? "Published" : "Draft"}
                </span>
              </p>
            </div>
            <div className="flex gap-1">
              <Button size="icon" variant="ghost" onClick={() => openShare(p)} title="Share to social media">
                <Share2 className="w-4 h-4" />
              </Button>
              <Button size="icon" variant="ghost" onClick={() => togglePublish(p)} title={p.is_published ? "Unpublish" : "Publish"}>
                {p.is_published ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </Button>
              <Button size="icon" variant="ghost" onClick={() => { setEditing(p); setIsNew(false); }}>
                <Pencil className="w-4 h-4" />
              </Button>
              <Button size="icon" variant="ghost" onClick={() => remove(p.id)}>
                <Trash2 className="w-4 h-4 text-destructive" />
              </Button>
            </div>
          </div>
        ))}
        {posts.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">No blog posts yet.</p>
        )}
      </div>

      <Dialog open={!!shareTarget} onOpenChange={(o) => !o && setShareTarget(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Share to Social Media</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Platforms</p>
              <select
                className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                value={sharePlatform}
                onChange={(e) => setSharePlatform(e.target.value as any)}
              >
                <option value="both">Both Facebook & Instagram</option>
                <option value="facebook">Facebook only</option>
                <option value="instagram">Instagram only</option>
              </select>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs text-muted-foreground">Caption (editable)</p>
                <button type="button" onClick={() => copyText(shareCaption, "Caption")} className="text-xs text-primary hover:underline">Copy Caption</button>
              </div>
              <Textarea rows={8} value={shareCaption} onChange={(e) => setShareCaption(e.target.value)} />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs text-muted-foreground">Hashtags (auto-generated, editable)</p>
                <button type="button" onClick={() => copyText(shareHashtags, "Hashtags")} className="text-xs text-primary hover:underline">Copy Hashtags</button>
              </div>
              <Textarea rows={3} value={shareHashtags} onChange={(e) => setShareHashtags(e.target.value)} />
            </div>
            {shareTarget?.featured_image_url && (
              <img src={shareTarget.featured_image_url} alt="" className="w-full max-h-40 object-cover rounded" />
            )}
            {!shareTarget?.featured_image_url && (
              <p className="text-xs text-destructive">⚠ This post has no featured image. Instagram requires an image.</p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShareTarget(null)}>Cancel</Button>
            <Button onClick={doShare} disabled={sharing}>
              {sharing ? <><Loader2 className="w-4 h-4 mr-1 animate-spin" /> Sharing…</> : "Share now"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminBlog;
