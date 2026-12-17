import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import serverlessChromium from "@sparticuz/chromium";
import { chromium as playwrightChromium } from "@playwright/test";

const seedRoutes = ["/", "/about", "/services", "/packages", "/offers", "/portfolio", "/contact", "/commercial", "/property-care", "/careers", "/shop", "/blog"];
const allowedRoute = /^\/(?:packages|blog)\/[a-z0-9-]+\/?$|^\/services\/(?:category\/)?[a-z0-9-]+\/?$/i;
const maxRoutes = 150;
const sitemapXml = await readFile("dist/sitemap.xml", "utf8").catch(() => "");
const sitemapRoutes = [...sitemapXml.matchAll(/<loc>(.*?)<\/loc>/g)]
  .map(([, value]) => {
    try { return new URL(value).pathname; } catch { return null; }
  })
  .filter((pathname) => pathname && allowedRoute.test(pathname));
const baseUrl = "http://127.0.0.1:4173";
const appShellHtml = await readFile("dist/index.html", "utf8");
await writeFile("dist/app-shell.html", appShellHtml, "utf8");
const server = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "preview", "--host", "127.0.0.1", "--port", "4173", "--strictPort"], { stdio: "inherit", env: process.env });
let browser;

try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    try { const response = await fetch(baseUrl); if (response.ok) { ready = true; break; } } catch {}
    await delay(1000);
  }
  if (!ready) throw new Error("Vite preview server did not become ready.");

  const launchOptions = process.env.VERCEL
    ? { args: serverlessChromium.args, executablePath: await serverlessChromium.executablePath(), headless: true }
    : { headless: true };
  browser = await playwrightChromium.launch(launchOptions);
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.on("pageerror", (error) => console.error(`[prerender browser error] ${error.message}`));
  page.on("console", (message) => { if (message.type() === "error") console.error(`[prerender console error] ${message.text()}`); });
  const routes = new Set([...seedRoutes, ...sitemapRoutes]);
  const pending = [...routes];
  const processed = new Set();

  while (pending.length) {
    const route = pending.shift();
    if (processed.has(route)) continue;
    processed.add(route);

    const response = await page.goto(`${baseUrl}${route}`, { waitUntil: "networkidle", timeout: 60000 });
    if (!response?.ok()) throw new Error(`Prerender failed for ${route}: HTTP ${response?.status() ?? "no response"}`);
    await page.locator("#root").waitFor({ state: "attached", timeout: 15000 });
    try {
      await page.waitForFunction(() => { const root = document.querySelector("#root"); return !!root && root.children.length > 0; }, { timeout: 30000 });
    } catch (error) {
      const pageErrors = await page.locator("#root").evaluate((root) => ({ childCount: root.children.length, text: root.textContent?.slice(0, 500) ?? "" })).catch(() => null);
      throw new Error(`React app did not render on ${route}. Root state: ${JSON.stringify(pageErrors)}. Cause: ${error instanceof Error ? error.message : String(error)}`);
    }
    await page.waitForTimeout(1200);
    if (route === "/services" || route.startsWith("/services/category/") || route === "/packages") {
      await page.locator('[data-prerender-ready="true"]').waitFor({ state: "attached", timeout: 30000 });
    }

    const discovered = await page.locator("a[href]").evaluateAll((anchors) => anchors
      .map((anchor) => {
        const url = new URL(anchor.href);
        return url.origin === window.location.origin ? url.pathname : null;
      }));
    const filteredRoutes = discovered.filter((pathname) => pathname && pathname.length <= 180 && allowedRoute.test(pathname));

    for (const pathname of filteredRoutes) {
      if (!routes.has(pathname) && routes.size < maxRoutes) {
        routes.add(pathname);
        pending.push(pathname);
      }
    }

    const pageTitle = await page.title();
    const h1 = await page.locator("main h1").first().textContent().catch(() => null);
    const canonicalLinks = await page.locator('link[rel="canonical"]').evaluateAll((links) => links.map((link) => link.href));
    const canonical = canonicalLinks[canonicalLinks.length - 1];
    if (!pageTitle || !h1?.trim()) throw new Error(`Missing route-specific title or H1 on ${route}`);
    if (canonicalLinks.length !== 1 || !canonical?.startsWith("https://www.conceptcleaningservices.co.ke/")) {
      throw new Error(`Missing, duplicate or incorrect production canonical on ${route}: ${canonicalLinks.join(", ") || "none"}`);
    }

    const html = (await page.content())
      // Remove Meta Pixel scripts injected by the prerender browser. The original
      // inline Pixel bootstrap remains and will load scripts for the real visitor domain.
      .replace(/<script\b[^>]*src=["']https:\/\/connect\.facebook\.net\/signals\/config\/[^"']*["'][^>]*><\/script>/gi, "")
      .replace(/<script\b[^>]*src=["']https:\/\/connect\.facebook\.net\/en_US\/fbevents\.js[^"']*["'][^>]*><\/script>/gi, "");
    const outputDir = route === "/" ? "dist" : path.join("dist", route.slice(1));
    await mkdir(outputDir, { recursive: true });
    await writeFile(path.join(outputDir, "index.html"), html, "utf8");
    console.log(`Prerendered ${route}`);
  }

  console.log(`Prerendered ${processed.size} public routes in total`);
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  server.kill("SIGTERM");
}
