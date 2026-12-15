import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import serverlessChromium from "@sparticuz/chromium";
import { chromium as playwrightChromium } from "@playwright/test";

const routes = ["/", "/about", "/services", "/packages", "/offers", "/portfolio", "/contact", "/commercial", "/property-care", "/careers", "/shop", "/blog"];
const baseUrl = "http://127.0.0.1:4173";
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
  for (const route of routes) {
    const response = await page.goto(`${baseUrl}${route}`, { waitUntil: "networkidle", timeout: 60000 });
    if (!response?.ok()) throw new Error(`Prerender failed for ${route}: HTTP ${response?.status() ?? "no response"}`);
    await page.locator("#root").waitFor({ state: "attached", timeout: 15000 });
    await page.waitForFunction(() => { const root = document.querySelector("#root"); return !!root && root.children.length > 0; }, { timeout: 30000 });
    await page.waitForTimeout(1200);
    const html = (await page.content())
      // Remove Meta Pixel scripts injected by the prerender browser. The original
      // inline Pixel bootstrap remains and will load scripts for the real visitor domain.
      .replace(/<script\\b[^>]*src=["']https:\\/\\/connect\\.facebook\\.net\\/signals\\/config\\/[^"']*["'][^>]*><\\/script>/gi, "")
      .replace(/<script\\b[^>]*src=["']https:\\/\\/connect\\.facebook\\.net\\/en_US\\/fbevents\\.js[^"']*["'][^>]*><\\/script>/gi, "");
    const outputDir = route === "/" ? "dist" : path.join("dist", route.slice(1));
    await mkdir(outputDir, { recursive: true });
    await writeFile(path.join(outputDir, "index.html"), html, "utf8");
    console.log(`Prerendered ${route}`);
  }
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  server.kill("SIGTERM");
}
