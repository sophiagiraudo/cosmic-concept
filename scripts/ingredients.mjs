/**
 * Cuts the official ingredient photographs (© Kylie Cosmetics, from the product pages) out of
 * their backgrounds with a local segmentation model, trims them and writes small WebP sprites.
 *   in:  assets-in/ingredients/*.jpg   out: public/ingredients/<name>.webp
 */
import { removeBackground } from "@imgly/background-removal-node";
import sharp from "sharp";
import fs from "node:fs/promises";

const MAP = {
  "20-v1": "pink-pepper",
  "20-v2": "pear",
  "20-v3": "vanilla-orchid",
  "20-v4": "lavender",
  "20-v5": "sandalwood",
  "20-v6": "amber",
  "int-star-jasmine": "star-jasmine",
  "int-blood-orange": "blood-orange",
  "int-golden-amber-accord": "golden-amber",
  "int-benzoin": "benzoin",
  "int-vanilla": "vanilla",
};

await fs.mkdir("public/ingredients", { recursive: true });
for (const [src, name] of Object.entries(MAP)) {
  const file = new Blob([await fs.readFile(`assets-in/ingredients/${src}.jpg`)], { type: "image/jpeg" });
  const blob = await removeBackground(file, { model: "medium", output: { format: "image/png" } });
  const png = Buffer.from(await blob.arrayBuffer());
  const out = await sharp(png).trim({ threshold: 1 }).resize(512, 512, { fit: "inside", withoutEnlargement: true }).webp({ quality: 86, alphaQuality: 90 }).toFile(`public/ingredients/${name}.webp`);
  console.log(name, out.width, out.height, out.size);
}
