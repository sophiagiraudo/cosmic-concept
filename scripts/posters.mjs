// Renders the WebGL scene at each chapter into public/renders/*.webp (the no-WebGL fallback and the
// first-paint poster), docs/screenshots/*.webp (full UI) and public/og.jpg. Needs `npm run build` first.
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import sharp from "sharp";
import { CHROME, serve } from "./lib/serve.mjs";

const SHOTS = [
  // [file name, hash, progress inside the section 0..1, fragrance index or null]
  ["hero", "silhouette", 0.0],
  ["form", "form", 0.55],
  ["object", "object", 0.45],
  ["cosmic", "collection", 0.12],
  ["cosmic-2-0", "collection", 0.5],
  ["cosmic-intense", "collection", 0.85],
  ["notes", "notes", 0.4],
  ["closing", "closing", 0.55],
];

const site = await serve();
const browser = await chromium.launch(CHROME);
await mkdir("public/renders", { recursive: true });
await mkdir("docs/screenshots", { recursive: true });

async function capture(viewport, suffix) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  await page.goto(site.url + "/", { waitUntil: "networkidle" });
  await page.waitForSelector("html.gl-ready", { timeout: 20000 });
  for (const [name, id, at] of SHOTS) {
    await page.evaluate(
      ([id, at]) => {
        const s = document.getElementById(id);
        const top = s.getBoundingClientRect().top + scrollY;
        scrollTo({ top: top + (s.offsetHeight - innerHeight) * at, behavior: "auto" });
      },
      [id, at],
    );
    await page.waitForTimeout(name === "hero" ? 4200 : 2600); // let the damped poses (and the opening formation) settle
    await sharp(await page.screenshot()).webp({ quality: 85 }).toFile(`docs/screenshots/${name}${suffix}.webp`);
    // scene only: hide the interface
    await page.addStyleTag({ content: "body *:not(canvas){visibility:hidden!important} canvas{visibility:visible!important}" }).then((h) => h);
    const buf = await page.screenshot();
    await page.evaluate(() => document.querySelectorAll("style").forEach((s) => s.textContent?.startsWith("body *:not(canvas)") && s.remove()));
    await sharp(buf).webp({ quality: 78 }).toFile(`public/renders/${name}${suffix}.webp`);
    if (name === "object" && !suffix) await sharp(buf).resize(1200, 630, { fit: "cover" }).jpeg({ quality: 82 }).toFile("public/og.jpg");
    console.log("ok", name + suffix);
  }
  await page.close();
}

try {
  await capture({ width: 1600, height: 1000 }, "");
  await capture({ width: 760, height: 1100 }, "-m");
} finally {
  await browser.close();
  await site.close();
}
