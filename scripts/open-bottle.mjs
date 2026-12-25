/**
 * The Cosmic bottle with its cap off (official photograph KJP_CKJ_24_100ml_Open_V1, © Kylie Cosmetics):
 * the body with its rose-metal sprayer, and the orb cap lying beside it, cut out separately with a local
 * segmentation model, for the making scene.
 *   in: assets-in/cand/KJP_CKJ_24_100ml_Open_V1.jpg (1600²)   out: public/products/cosmic-open-{body,cap}.webp
 */
import { removeBackground } from "@imgly/background-removal-node";
import sharp from "sharp";
import fs from "node:fs";

sharp.cache(false);
const SRC = "assets-in/cand/KJP_CKJ_24_100ml_Open_V1.jpg";
const png = await sharp(SRC).png().toBuffer();
const cut = Buffer.from(await (await removeBackground(new Blob([png], { type: "image/png" }), { model: "medium", output: { format: "image/png" } })).arrayBuffer());
const { width, height } = await sharp(cut).metadata();
// the body stands on the left, the cap lies to its right; the mask is empty around x = 960
const SPLIT = 960;
// trim keeps faint mask rows and columns, which would push the bottle off-centre: crop to the solid pixels
const solid = async (buf) => {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x0 = info.width, x1 = 0, y0 = info.height, y1 = 0;
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++)
      if (data[(y * info.width + x) * 4 + 3] > 60) {
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
  return sharp(buf).extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 }).png().toBuffer();
};
const part = async (left, w, out, h) => {
  const buf = await solid(await sharp(cut).extract({ left, top: 0, width: w, height }).png().toBuffer());
  const img = await sharp(buf).resize({ height: h, withoutEnlargement: true }).webp({ quality: 88, alphaQuality: 94 }).toBuffer();
  fs.writeFileSync(out, img);
  console.log(out, (await sharp(img).metadata()).width, (await sharp(img).metadata()).height, img.length);
};
await part(0, SPLIT, "public/products/cosmic-open-body.webp", 1400);
await part(SPLIT, width - SPLIT, "public/products/cosmic-open-cap.webp", 600);
