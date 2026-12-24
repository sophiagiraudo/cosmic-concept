// Pre-renders the three colour swatches (radial gradients) as tiny images. Painting a CSS
// radial-gradient for the first time cost one ~180 ms frame in Chrome when the selector appeared.
import sharp from "sharp";

const SWATCHES = {
  cosmic: ["#ffffff", 0, "#f2d8dc", 45, "#c59aa4", 100],
  "cosmic-2-0": ["#ffffff", 0, "#b9bfca", 40, "#262a35", 100],
  "cosmic-intense": ["#ff8d7c", 0, "#c2111b", 55, "#540507", 100],
};
for (const [id, s] of Object.entries(SWATCHES)) {
  const stops = [0, 2, 4].map((i) => `<stop offset="${s[i + 1]}%" stop-color="${s[i]}"/>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><defs><radialGradient id="g" cx="35%" cy="30%" r="80%" fx="35%" fy="30%">${stops}</radialGradient></defs><circle cx="24" cy="24" r="24" fill="url(#g)"/><circle cx="24" cy="24" r="23.5" fill="none" stroke="rgba(0,0,0,0.12)"/></svg>`;
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(`public/swatches/${id}.png`);
}
console.log("ok");
