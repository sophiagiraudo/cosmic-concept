/**
 * Pure scroll → story mapping. No DOM, no three.js: everything here is unit-tested.
 *
 * The page scrolls natively. Each scene is a tall <section>; its progress is how far
 * the viewport has travelled through it (0 at its top, 1 when its bottom reaches the
 * bottom of the viewport). Every visual state is a function of these numbers, so
 * entering through an anchor, going back, or resizing always lands on a coherent state.
 */

export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));

export const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Progress of a section given its bounding rect top/height and the viewport height. */
export function sectionProgress(top: number, height: number, viewport: number): number {
  const travel = height - viewport;
  if (travel <= 0) return top <= 0 ? 1 : 0;
  return clamp(-top / travel);
}

/**
 * Collection timing. The collection is made of `count` equal steps (one <article>
 * per fragrance). `stepPos` is how many steps the viewport top has travelled into
 * the section (article i starts at i). During each step the variant rests for the
 * first `hold` share, then turns into the next one. Returns a value in [0, count-1].
 * Because article i begins exactly at step i, a native #anchor jump lands at rest.
 */
export const COLLECTION_HOLD = 0.55;
/** Where inside a step the selector lands: comfortably inside the rest. */
export const REST_OFFSET = 0.2;

export function collectionValue(stepPos: number, count: number, hold = COLLECTION_HOLD): number {
  if (count <= 1) return 0;
  const p = clamp(stepPos, 0, count - 1);
  const step = Math.floor(p);
  if (step >= count - 1) return count - 1;
  return step + smoothstep(hold, 1, p - step);
}

/** Absolute scroll Y that shows variant `index` at rest. */
export function variantScrollTarget(index: number, count: number, sectionTop: number, stepHeight: number): number {
  const i = clamp(Math.round(index), 0, Math.max(0, count - 1));
  return Math.round(sectionTop + (i + REST_OFFSET) * stepHeight);
}

/** Fade window: 0 before a, ramps to 1 by b, holds, ramps down from c to 0 at d. */
export function windowed(x: number, a: number, b: number, c: number, d: number): number {
  return smoothstep(a, b, x) * (1 - smoothstep(c, d, x));
}

export function activeIndex(value: number, count: number): number {
  return clamp(Math.round(value), 0, Math.max(0, count - 1));
}

/** Split a continuous variant value into the two variants being blended. */
export function blendPair(value: number, count: number) {
  const v = clamp(value, 0, Math.max(0, count - 1));
  const a = Math.floor(v);
  const b = Math.min(count - 1, a + 1);
  return { a, b, t: v - a };
}

/** Notes stage in [0, 2]: 0 opening, 1 heart, 2 base (continuous). */
export function notesStage(progress: number): number {
  // three equal bands with a soft hand-off
  const p = clamp(progress) * 3;
  const band = Math.min(2, Math.floor(p));
  if (band >= 2) return 2;
  return band + smoothstep(0.7, 1, p - band);
}

/* ---------- Scene 02: from matter to form ---------- */

export interface FormState {
  /** 0 = clay lump, 1 = bottle silhouette */
  morph: number;
  /** depth of the two pressure hollows, 0..1 */
  press: number;
  /** 0 = glass look, 1 = clay look */
  clay: number;
  /** two abstract bodies: 0 far away, 1 touching */
  bodies: number;
  /** cap: 0 seated, 1 lifted away */
  capLift: number;
}

export function formState(p: number): FormState {
  const x = clamp(p);
  const soften = smoothstep(0.02, 0.24, x); // glass softens into clay
  const morph = x < 0.26 ? 1 - soften : smoothstep(0.34, 0.78, x);
  const press = x < 0.26 ? 1 - soften : smoothstep(0.36, 0.6, x);
  const clay = smoothstep(0.02, 0.2, x) * (1 - smoothstep(0.74, 0.94, x));
  const bodies = smoothstep(0.24, 0.44, x) * (1 - smoothstep(0.6, 0.8, x));
  const capLift = smoothstep(0.04, 0.2, x) * (1 - smoothstep(0.82, 0.98, x));
  return { morph, press, clay, bodies, capLift };
}

/* ---------- colour helpers ---------- */

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mixHex(a: string, b: string, t: number): string {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const c = ca.map((v, i) => Math.round(lerp(v, cb[i], clamp(t))));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

/** WCAG relative luminance contrast ratio. */
export function contrastRatio(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = hexToRgb(hex).map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
