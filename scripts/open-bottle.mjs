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
const part = async (left, w, out, h) => {
  const buf = await sharp(cut).extract({ left, top: 0, width: w, height }).png().toBuffer();
  const img = await sharp(buf).trim({ threshold: 1 }).resize({ height: h, withoutEnlargement: true }).webp({ quality: 88, alphaQuality: 94 }).toBuffer();
  fs.writeFileSync(out, img);
  console.log(out, (await sharp(img).metadata()).width, (await sharp(img).metadata()).height, img.length);
};
await part(0, SPLIT, "public/products/cosmic-open-body.webp", 1400);
await part(SPLIT, width - SPLIT, "public/products/cosmic-open-cap.webp", 600);
