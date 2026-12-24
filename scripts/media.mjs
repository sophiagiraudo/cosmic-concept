/**
 * Campaign media for the backdrops (© Kylie Cosmetics, from kyliecosmetics.com), sized for the web.
 *   - the hero poster: the first frame of the wide Cosmic 2.0 film (the hero plays the whole film)
 *   - the Cosmic "pink shadow" still and the 2.0 "the scent" still
 *   - the 2.0 pen spray, cut out of the 2.0 size photograph with a local segmentation model
 *   - the three films, re-encoded from the 4K originals to web sizes (ffmpeg-static, H.264)
 *   in: assets-in/cand/*.jpg, assets-in/media/*.mp4   out: public/photos, public/products, public/video
 */
import { removeBackground } from "@imgly/background-removal-node";
import ffmpeg from "ffmpeg-static";
import { execFileSync } from "node:child_process";
import sharp from "sharp";
import fs from "node:fs";

sharp.cache(false);

// films: originals from the product pages (Shopify CDN), re-encoded without audio
const encode = (src, out, scale) =>
  execFileSync(ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", "-i", src, "-vf", `scale=${scale}:flags=lanczos`, "-an",
    "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "29", "-maxrate", "3.5M", "-bufsize", "7M",
    "-pix_fmt", "yuv420p", "-movflags", "+faststart", out]);
// 2.0 film, wide: it fills the whole screen behind the hero, so it gets more resolution and bitrate
execFileSync(ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", "-i", "assets-in/media/2-0-7ea9c418c7d84c97b4300dbe7c64f960.mp4",
  "-vf", "scale=1920:-2:flags=lanczos", "-an", "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-tune", "film", "-crf", "21",
  "-maxrate", "7M", "-bufsize", "14M", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "public/video/cosmic-2-0-splash.mp4"]);
encode("assets-in/media/intense-4k.mp4", "public/video/cosmic-intense.mp4", "1600:-2");
const write = async (pipeline, file) => {
  const buf = await pipeline.toBuffer();
  fs.writeFileSync(file, buf);
  console.log(file, buf.length);
};

await write(sharp("assets-in/cand/pink-shadow.jpg").resize(1400).webp({ quality: 80 }), "public/photos/cosmic-pink-shadow.webp");
await write(sharp("assets-in/cand/scent-2-0.jpg").resize(1600).webp({ quality: 80 }), "public/photos/cosmic-2-0-scent.webp");
// Kylie holding Cosmic to the light, and the 2.0 launch portrait among bokeh (kyliecosmetics.com banners)
await write(sharp("assets-in/cand/fragrance-0307.jpg").webp({ quality: 82 }), "public/photos/cosmic-portrait.webp");
await write(sharp("assets-in/cand/banner-2-0-hp.jpg").webp({ quality: 82 }), "public/photos/cosmic-2-0-banner.webp");

// the pen stands upright near the middle of the 1600×1178 size photograph
const crop = await sharp("assets-in/cand/trio-2-0.jpg").extract({ left: 640, top: 50, width: 140, height: 790 }).png().toBuffer();
const cut = await removeBackground(new Blob([crop], { type: "image/png" }), { model: "medium", output: { format: "image/png" } });
await write(
  sharp(Buffer.from(await cut.arrayBuffer())).trim({ threshold: 1 }).resize({ height: 900, withoutEnlargement: true }).webp({ quality: 86, alphaQuality: 92 }),
  "public/products/cosmic-2-0-pen.webp",
);

// hero poster: the wide film's first frame (the hero plays the whole film)
const frame = execFileSync(ffmpeg, ["-hide_banner", "-loglevel", "error", "-i", "public/video/cosmic-2-0-splash.mp4", "-frames:v", "1", "-f", "image2pipe", "-c:v", "png", "-"]);
await write(sharp(frame).webp({ quality: 74 }), "public/photos/cosmic-hero-poster.webp");
