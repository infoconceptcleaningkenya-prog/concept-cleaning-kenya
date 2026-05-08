import { corsHeaders } from "@supabase/supabase-js/cors";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.0";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

interface ShareBody {
  action: "share" | "test";
  platform?: "facebook" | "instagram" | "both";
  caption?: string;
  imageUrl?: string;
  link?: string;
}

const getSettings = async (admin: ReturnType<typeof createClient>) => {
  const { data } = await admin.from("admin_settings").select("key,value");
  const map: Record<string, string> = {};
  (data ?? []).forEach((r: any) => (map[r.key] = r.value));
  return map;
};

const postToFacebook = async (pageId: string, token: string, message: string, link?: string, imageUrl?: string) => {
  if (imageUrl) {
    const url = `https://graph.facebook.com/v21.0/${pageId}/photos`;
    const body = new URLSearchParams({ url: imageUrl, caption: message, access_token: token });
    const res = await fetch(url, { method: "POST", body });
    const json = await res.json();
    if (!res.ok) throw new Error(`Facebook: ${JSON.stringify(json)}`);
    return json;
  }
  const url = `https://graph.facebook.com/v21.0/${pageId}/feed`;
  const body = new URLSearchParams({ message, access_token: token, ...(link ? { link } : {}) });
  const res = await fetch(url, { method: "POST", body });
  const json = await res.json();
  if (!res.ok) throw new Error(`Facebook: ${JSON.stringify(json)}`);
  return json;
};

const postToInstagram = async (igId: string, token: string, caption: string, imageUrl: string) => {
  // Step 1: create container
  const createUrl = `https://graph.facebook.com/v21.0/${igId}/media`;
  const createBody = new URLSearchParams({ image_url: imageUrl, caption, access_token: token });
  const createRes = await fetch(createUrl, { method: "POST", body: createBody });
  const createJson = await createRes.json();
  if (!createRes.ok) throw new Error(`Instagram create: ${JSON.stringify(createJson)}`);

  // Step 2: publish
  const pubUrl = `https://graph.facebook.com/v21.0/${igId}/media_publish`;
  const pubBody = new URLSearchParams({ creation_id: createJson.id, access_token: token });
  const pubRes = await fetch(pubUrl, { method: "POST", body: pubBody });
  const pubJson = await pubRes.json();
  if (!pubRes.ok) throw new Error(`Instagram publish: ${JSON.stringify(pubJson)}`);
  return pubJson;
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
    const settings = await getSettings(admin);
    const fbPageId = settings.fb_page_id;
    const fbToken = settings.fb_access_token;
    const igId = settings.ig_business_account_id;
    const igToken = settings.ig_access_token || fbToken;

    const body = (await req.json().catch(() => ({}))) as ShareBody;

    if (body.action === "test") {
      const results: Record<string, any> = {};
      if (fbPageId && fbToken) {
        const r = await fetch(`https://graph.facebook.com/v21.0/${fbPageId}?fields=name&access_token=${fbToken}`);
        results.facebook = await r.json();
      } else results.facebook = { error: "Missing FB page id or token" };

      if (igId && igToken) {
        const r = await fetch(`https://graph.facebook.com/v21.0/${igId}?fields=username&access_token=${igToken}`);
        results.instagram = await r.json();
      } else results.instagram = { error: "Missing IG business account id or token" };

      return new Response(JSON.stringify(results), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const platform = body.platform ?? "both";
    const caption = (body.caption ?? "").trim();
    if (!caption) throw new Error("Caption required");

    const out: Record<string, any> = {};

    if (platform === "facebook" || platform === "both") {
      if (!fbPageId || !fbToken) throw new Error("Facebook not configured");
      out.facebook = await postToFacebook(fbPageId, fbToken, caption, body.link, body.imageUrl);
    }
    if (platform === "instagram" || platform === "both") {
      if (!igId || !igToken) throw new Error("Instagram not configured");
      if (!body.imageUrl) throw new Error("Instagram requires an image URL");
      out.instagram = await postToInstagram(igId, igToken, caption, body.imageUrl);
    }

    return new Response(JSON.stringify({ success: true, ...out }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return new Response(JSON.stringify({ success: false, error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
