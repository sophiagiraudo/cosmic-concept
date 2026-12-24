// End-to-end checks against the production export (run `npm run build` first).
// Uses the locally installed Chrome. Prints a pass/fail line per check and Web Vitals measured in the lab.
import { writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { CHROME, serve } from "./lib/serve.mjs";

const DISCLAIMER =
  "Unofficial concept experience — design & development by Sofía Giraudo / SENVAIS. Not affiliated with Kylie Cosmetics.";

const site = await serve("out", 4621);
const browser = await chromium.launch(CHROME);
const results = [];
const check = async (name, fn) => {
  try {
    const detail = await fn();
    results.push({ name, ok: true, detail });
    console.log("PASS", name, detail ?? "");
  } catch (e) {
    results.push({ name, ok: false, detail: String(e.message ?? e) });
    console.log("FAIL", name, "—", e.message ?? e);
  }
};
const assert = (c, msg) => {
  if (!c) throw new Error(msg);
};

const vitals = `
  window.__v = { lcp: 0, cls: 0, inp: 0, lcpAll: [] };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) { __v.lcpAll.push(Math.round(e.startTime) + " " + (e.element?.className || e.element?.tagName)); __v.lcp = e.startTime; __v.lcpEl = (e.element?.tagName || "?") + "." + (e.element?.className || "") + " " + (e.url || "").split("/").pop(); } }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) __v.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.interactionId && e.duration > __v.inp) { __v.inp = e.duration; __v.worst = e.name + " on " + (e.target?.textContent || e.target?.tagName || "?").slice(0, 30) + " (input delay " + Math.round(e.processingStart - e.startTime) + " ms, processing " + Math.round(e.processingEnd - e.processingStart) + " ms)"; } }).observe({ type: "event", buffered: true, durationThreshold: 16 });
`;

try {
  // ---------------------------------------------------------------- desktop
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(vitals);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(site.url + "/", { waitUntil: "load" });

  await check("exact footer disclaimer", async () => {
    const t = (await page.locator("footer").innerText()).replace(/\s+/g, " ");
    assert(t.includes(DISCLAIMER), "disclaimer missing or altered");
  });
  await check("visible 'not official' notice in the hero", async () => {
    // the opening keeps an "Unofficial concept" label on screen; the full notice lives in the footer
    const tag = page.locator(".masthead__tag");
    assert(await tag.isVisible(), "unofficial label not visible");
    assert(/unofficial concept/i.test(await tag.innerText()), "wrong label");
    assert(/Not the official website/.test(await page.locator(".footer__legal").innerText()), "footer notice wording");
  });
  await check("photo credit present", async () => {
    assert((await page.locator("text=© Kylie Cosmetics").count()) >= 1, "no credit");
  });
  await check("one h1 and every scene labelled", async () => {
    assert((await page.locator("h1").count()) === 1, "h1 count");
    for (const id of ["silhouette", "form", "object", "collection", "notes", "closing"])
      assert((await page.locator(`#${id}[aria-labelledby]`).count()) === 1, `#${id}`);
  });
  await check("no fake checkout / no audio", async () => {
    assert((await page.locator("audio, video[autoplay]:not([muted])").count()) === 0, "audio element found");
    const text = (await page.locator("body").innerText()).toLowerCase();
    assert(!/add to (bag|cart)|checkout|buy now/.test(text), "shop wording found");
  });
  await check("WebGL scene starts", async () => {
    await page.waitForSelector("html.gl-ready", { timeout: 20000 });
  });
  await check("native scroll is not hijacked", async () => {
    await page.mouse.wheel(0, 1200);
    await page.waitForTimeout(400);
    const y = await page.evaluate(() => scrollY);
    assert(y > 600, `scrollY ${y}`);
  });
  await check("skip link and keyboard focus", async () => {
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(1200); // let the scene settle after the instant jump (see docs/qa.md)
    await page.keyboard.press("Tab");
    const first = await page.evaluate(() => document.activeElement?.className);
    assert(String(first).includes("skip"), `first focus: ${first}`);
  });
  await check("variant selector changes fragrance (click + arrow keys)", async () => {
    await page.evaluate(() => document.getElementById("collection").scrollIntoView());
    await page.waitForTimeout(1200);
    const sel = page.locator(".selector a");
    await sel.nth(2).click();
    await page.waitForFunction(() => document.querySelector('.selector a[aria-current="true"]')?.getAttribute("data-index") === "2", null, { timeout: 8000 });
    await page.locator('.selector a[aria-current="true"]').focus();
    await page.keyboard.press("ArrowLeft");
    await page.waitForFunction(() => document.querySelector('.selector a[aria-current="true"]')?.getAttribute("data-index") === "1", null, { timeout: 8000 });
    return "intense → 2.0";
  });
  await check("notes tabs (ARIA tablist)", async () => {
    await page.evaluate(() => document.getElementById("notes").scrollIntoView());
    const tabs = page.locator('[role="tab"]');
    assert((await tabs.count()) === 3, "tab count");
    await tabs.nth(0).click();
    await page.waitForFunction(() => document.querySelector('[role="tab"]')?.getAttribute("aria-selected") === "true", null, { timeout: 3000 });
    assert(/star jasmine/.test(await page.locator('[role="tabpanel"]').innerText()), "notes not shown");
  });
  await check("no runtime errors", async () => {
    assert(errors.length === 0, errors.join(" | "));
  });
  const v = await page.evaluate(() => window.__v);
  await check(`desktop vitals (lab): LCP ${Math.round(v.lcp)} ms (${v.lcpEl}), CLS ${v.cls.toFixed(3)}, INP ${Math.round(v.inp)} ms — slowest: ${v.worst}`, async () => {
    assert(v.lcp <= 2500, "LCP over 2.5 s");
    assert(v.cls <= 0.1, "CLS over 0.1");
    assert(v.inp <= 200, "INP over 200 ms");
  });
  await ctx.close();

  // ---------------------------------------------------------------- mobile, throttled
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await mctx.addInitScript(vitals);
  const m = await mctx.newPage();
  const cdp = await mctx.newCDPSession(m);
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await m.goto(site.url + "/", { waitUntil: "load" });
  await m.waitForTimeout(3000);
  await check("mobile: no horizontal overflow", async () => {
    const w = await m.evaluate(() => document.documentElement.scrollWidth);
    assert(w <= 390, `scrollWidth ${w}`);
  });
  // read LCP before any scroll (a programmatic scroll does not end LCP in the lab, a real touch does)
  const lcpAtRest = await m.evaluate(() => ({ lcp: window.__v.lcp, lcpEl: window.__v.lcpEl, lcpAll: window.__v.lcpAll }));
  await m.evaluate(() => document.getElementById("notes").scrollIntoView());
  await m.waitForTimeout(1500);
  await m.locator('[role="tab"]').nth(1).tap();
  await m.waitForTimeout(300);
  await m.locator('[role="tab"]').nth(2).tap();
  await m.waitForTimeout(500);
  const mv = { ...(await m.evaluate(() => window.__v)), ...lcpAtRest };
  await check(`mobile vitals (lab, 4× CPU, slow 4G-ish): LCP ${Math.round(mv.lcp)} ms (${mv.lcpEl}), CLS ${mv.cls.toFixed(3)}, INP ${Math.round(mv.inp)} ms`, async () => {
    assert(mv.lcp <= 2500, "LCP over 2.5 s — candidates: " + mv.lcpAll.join(" | "));
    assert(mv.cls <= 0.1, "CLS over 0.1");
    assert(mv.inp <= 200, "INP over 200 ms");
  });
  await mctx.close();

  // ---------------------------------------------------------------- no WebGL + reduced motion
  const fctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  const f = await fctx.newPage();
  await f.goto(site.url + "/?nowebgl", { waitUntil: "load" });
  await check("no-WebGL fallback shows stills", async () => {
    await f.waitForSelector("html.no-webgl", { state: "attached", timeout: 8000 });
    assert((await f.locator("canvas").count()) === 0, "canvas rendered");
    await f.evaluate(() => document.getElementById("collection").scrollIntoView());
    await f.waitForTimeout(600);
    assert(await f.locator("#collection .still img").first().isVisible(), "still not visible");
  });
  await check("reduced motion is detected", async () => {
    assert(await f.evaluate(() => document.documentElement.classList.contains("reduced-motion")), "class missing");
  });
  await fctx.close();
} finally {
  await browser.close();
  await site.close();
}

await writeFile("docs/e2e-results.json", JSON.stringify({ date: new Date().toISOString(), results }, null, 2));
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
