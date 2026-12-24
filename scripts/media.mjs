/**
 * Campaign media for the backdrops (© Kylie Cosmetics, from kyliecosmetics.com), sized for the web.
 *   - the Cosmic 2.0 film's first frame, as the hero poster (needs the dev server on :4610)
 *   - the Cosmic "pink shadow" still and the 2.0 "the scent" still
 *   - the 2.0 pen spray, cut out of the 2.0 size photograph with a local segmentation model
 *   - the three films, re-encoded from the 4K originals to web sizes (ffmpeg-static, H.264)
 *   in: assets-in/cand/*.jpg, assets-in/media/*.mp4   out: public/photos, public/products, public/video
 */
import { removeBackground } from "@imgly/background-removal-node";
import ffmpeg from "ffmpeg-static";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";
import sharp from "sharp";
import fs from "node:fs";

sharp.cache(false);

// films: originals from the product pages (Shopify CDN), re-encoded without audio
const encode = (src, out, scale) =>
  execFileSync(ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", "-i", src, "-vf", `scale=${scale}:flags=lanczos`, "-an",
    "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "29", "-maxrate", "3.5M", "-bufsize", "7M",
    "-pix_fmt", "yuv420p", "-movflags", "+faststart", out]);
encode("assets-in/media/2-0-d2d9af5159e84d02b9168931c6d4362a.mp4", "public/video/cosmic-hero-film.mp4", "1080:1080"); // 2.0 film, square
encode("assets-in/media/2-0-7ea9c418c7d84c97b4300dbe7c64f960.mp4", "public/video/cosmic-2-0-splash.mp4", "1600:-2"); // 2.0 film, wide
encode("assets-in/media/intense-4k.mp4", "public/video/cosmic-intense.mp4", "1600:-2");
const write = async (pipeline, file) => {
  const buf = await pipeline.toBuffer();
  fs.writeFileSync(file, buf);
  console.log(file, buf.length);
};

await write(sharp("assets-in/cand/pink-shadow.jpg").resize(1400).webp({ quality: 80 }), "public/photos/cosmic-pink-shadow.webp");
await write(sharp("assets-in/cand/scent-2-0.jpg").resize(1600).webp({ quality: 80 }), "public/photos/cosmic-2-0-scent.webp");

// the pen stands upright near the middle of the 1600×1178 size photograph
const crop = await sharp("assets-in/cand/trio-2-0.jpg").extract({ left: 640, top: 50, width: 140, height: 790 }).png().toBuffer();
const cut = await removeBackground(new Blob([crop], { type: "image/png" }), { model: "medium", output: { format: "image/png" } });
await write(
  sharp(Buffer.from(await cut.arrayBuffer())).trim({ threshold: 1 }).resize({ height: 900, withoutEnlargement: true }).webp({ quality: 86, alphaQuality: 92 }),
  "public/products/cosmic-2-0-pen.webp",
);

// hero poster: the film's opening frame
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
await page.goto("http://localhost:4610/video/cosmic-hero-film.mp4");
const data = await page.evaluate(async () => {
  const v = document.querySelector("video");
  v.muted = true;
  v.pause();
  await new Promise((r) => (v.readyState > 0 ? r() : (v.onloadedmetadata = r)));
  v.currentTime = 0.4;
  await new Promise((r) => (v.onseeked = r));
  const c = document.createElement("canvas");
  c.width = c.height = 1200;
  c.getContext("2d").drawImage(v, 0, 0, 1200, 1200);
  return c.toDataURL("image/png");
});
await browser.close();
await write(sharp(Buffer.from(data.split(",")[1], "base64")).webp({ quality: 78 }), "public/photos/cosmic-hero-poster.webp");
