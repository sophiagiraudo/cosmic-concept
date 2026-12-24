// Cuts the official product photos (assets-in/products, © Kylie Cosmetics, used with credit in an
// unofficial concept) out of their studio background and writes web-ready WebP with alpha.
// Usage: node scripts/cutouts.mjs   →  public/products/<id>-<size>.webp
import sharp from "sharp";
import { mkdirSync, readdirSync } from "node:fs";

const SRC = "assets-in/products";
const OUT = "public/products";
const HEIGHT = 1400; // output height of the trimmed bottle (px)
mkdirSync(OUT, { recursive: true });

/** box-blur a single-channel mask (passes × 3x3) to soften the cut edge */
function feather(mask, W, H, passes) {
  let src = Uint8Array.from(mask);
  for (let p = 0; p < passes; p++) {
    const dst = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let sum = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        sum += src[yy * W + xx]; n++;
      }
      dst[y * W + x] = sum / n;
    }
    src = dst;
  }
  return src;
}

async function cutStudio(file) {
  const { data, info } = await sharp(`${SRC}/${file}`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const px = (x, y) => (y * W + x) * 3;

  // background colour per row, from both image edges
  const rowBg = [];
  for (let y = 0; y < H; y++) {
    const acc = [0, 0, 0];
    let n = 0;
    for (const x0 of [4, W - 60]) for (let x = x0; x < x0 + 56; x += 4) {
      const k = px(x, y);
      acc[0] += data[k]; acc[1] += data[k + 1]; acc[2] += data[k + 2]; n++;
    }
    rowBg.push(acc.map((v) => v / n));
  }
  // floor line: first row (lower half) where the edge colour jumps
  let floor = H;
  for (let y = Math.floor(H * 0.55); y < H - 2; y++) {
    const a = rowBg[y], b = rowBg[y + 2];
    if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 9) { floor = y; break; }
  }
  const dist = (x, y) => {
    const k = px(x, y), bg = rowBg[y];
    return Math.hypot(data[k] - bg[0], data[k + 1] - bg[1], data[k + 2] - bg[2]);
  };

  // flood the background from the borders (above the floor)
  const THR = 13;
  const bgMask = new Uint8Array(W * H);
  for (let y = floor; y < H; y++) for (let x = 0; x < W; x++) bgMask[y * W + x] = 1;
  const stack = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= W || y >= floor) return;
    const i = y * W + x;
    if (bgMask[i] || dist(x, y) > THR) return;
    bgMask[i] = 1;
    stack.push(i);
  };
  for (let x = 0; x < W; x++) push(x, 0);
  for (let y = 0; y < floor; y++) { push(0, y); push(W - 1, y); }
  while (stack.length) {
    const i = stack.pop();
    const x = i % W, y = (i / W) | 0;
    push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1);
  }

  // alpha: object = 255, background = 0, then feather the edge
  const alpha = Buffer.alloc(W * H);
  for (let i = 0; i < W * H; i++) alpha[i] = bgMask[i] ? 0 : 255;
  const soft = feather(alpha, W, H, 2);
  const rgba = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    rgba[i * 4] = data[i * 3];
    rgba[i * 4 + 1] = data[i * 3 + 1];
    rgba[i * 4 + 2] = data[i * 3 + 2];
    rgba[i * 4 + 3] = soft[i];
  }
  return { img: sharp(rgba, { raw: { width: W, height: H, channels: 4 } }), floor };
}

async function cleanAlpha(file) {
  // 2.0 PNGs already have alpha, with faint bands near the frame: drop weak alpha, re-feather
  const { data, info } = await sharp(`${SRC}/${file}`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const a = Buffer.alloc(W * H);
  for (let i = 0; i < W * H; i++) a[i] = data[i * 4 + 3] > 170 ? 255 : 0;
  const soft = feather(a, W, H, 1);
  for (let i = 0; i < W * H; i++) data[i * 4 + 3] = soft[i];
  return { img: sharp(data, { raw: { width: W, height: H, channels: 4 } }) };
}

for (const file of readdirSync(SRC).sort()) {
  const id = file.replace(/\.(jpg|png)$/, "");
  const { img, floor } = file.endsWith(".png") ? await cleanAlpha(file) : await cutStudio(file);
  // bounding box of the opaque pixels, plus a small margin
  const { data: px, info } = await img.raw().toBuffer({ resolveWithObject: true });
  let x0 = info.width, x1 = 0, y0 = info.height, y1 = 0;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    if (px[(y * info.width + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  const m = 6;
  x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m);
  x1 = Math.min(info.width - 1, x1 + m); y1 = Math.min(info.height - 1, y1 + m);
  await sharp(px, { raw: { width: info.width, height: info.height, channels: 4 } })
    .extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 })
    .resize({ height: HEIGHT, withoutEnlargement: true })
    .webp({ quality: 84, alphaQuality: 90, effort: 5 })
    .toFile(`${OUT}/${id}.webp`);
  const meta = await sharp(`${OUT}/${id}.webp`).metadata();
  console.log(id, `${meta.width}x${meta.height}`, floor ? `floor@${floor}` : "");
}
