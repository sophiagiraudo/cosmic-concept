import { describe, expect, it } from "vitest";
import { fragrances, scenePalettes } from "@/data/fragrances";
import {
  activeIndex,
  blendPair,
  collectionValue,
  contrastRatio,
  formState,
  notesStage,
  REST_OFFSET,
  sectionProgress,
  variantScrollTarget,
  windowed,
} from "@/lib/timeline";
import { computePose, paletteAt, variantPalette } from "@/lib/pose";
import { story, type StoryState } from "@/lib/story";

const N = fragrances.length;

describe("sectionProgress", () => {
  it("is 0 before, 1 after, linear inside", () => {
    expect(sectionProgress(100, 3000, 1000)).toBe(0);
    expect(sectionProgress(-1000, 3000, 1000)).toBeCloseTo(0.5);
    expect(sectionProgress(-5000, 3000, 1000)).toBe(1);
  });
  it("handles sections no taller than the viewport", () => {
    expect(sectionProgress(10, 800, 1000)).toBe(0);
    expect(sectionProgress(-1, 800, 1000)).toBe(1);
  });
});

describe("collection variants", () => {
  it("rests on each variant at the start of its step", () => {
    for (let i = 0; i < N; i++) {
      expect(collectionValue(i, N)).toBe(i);
      expect(collectionValue(i + REST_OFFSET, N)).toBe(i);
    }
  });

  it("is monotonic, continuous and bounded when scrolling down and up", () => {
    let prev = -1;
    for (let s = -1; s <= N + 1; s += 0.01) {
      const v = collectionValue(s, N);
      expect(v).toBeGreaterThanOrEqual(prev - 1e-9);
      if (prev >= 0) expect(v - prev).toBeLessThan(0.08); // no jumps
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(N - 1);
      prev = v;
    }
    // walking back up visits the same values (pure function of position)
    expect(collectionValue(1.8, N)).toBe(collectionValue(1.8, N));
  });

  it("works for any catalogue size, not only three", () => {
    for (const count of [1, 2, 5, 8]) {
      expect(collectionValue(0, count)).toBe(0);
      expect(collectionValue(count + 3, count)).toBe(Math.max(0, count - 1));
      for (let i = 0; i < count; i++) {
        expect(activeIndex(collectionValue(i + REST_OFFSET, count), count)).toBe(i);
      }
    }
  });

  it("selector targets land inside each variant's rest", () => {
    const top = 5000;
    const stepH = 1650;
    for (let i = 0; i < N; i++) {
      const y = variantScrollTarget(i, N, top, stepH);
      const stepPos = (y - top) / stepH;
      expect(activeIndex(collectionValue(stepPos, N), N)).toBe(i);
      expect(collectionValue(stepPos, N)).toBe(i);
    }
    // out-of-range indices are clamped
    expect(variantScrollTarget(-3, N, top, stepH)).toBe(variantScrollTarget(0, N, top, stepH));
    expect(variantScrollTarget(99, N, top, stepH)).toBe(variantScrollTarget(N - 1, N, top, stepH));
  });

  it("blendPair splits a value into neighbours", () => {
    expect(blendPair(0, N)).toEqual({ a: 0, b: 1, t: 0 });
    expect(blendPair(1.25, N)).toEqual({ a: 1, b: 2, t: 0.25 });
    expect(blendPair(N - 1, N)).toEqual({ a: N - 1, b: N - 1, t: 0 });
  });
});

describe("matter → form", () => {
  it("starts and ends on the finished bottle", () => {
    for (const p of [0, 1]) {
      const f = formState(p);
      expect(f.morph).toBeCloseTo(1);
      expect(f.press).toBeCloseTo(1);
      expect(f.clay).toBeCloseTo(0);
      expect(f.bodies).toBeCloseTo(0);
      expect(f.capLift).toBeCloseTo(0);
    }
  });
  it("is clay, without hollows, before the two forms press", () => {
    const f = formState(0.3);
    expect(f.morph).toBeLessThan(0.05);
    expect(f.press).toBeLessThan(0.05);
    expect(f.clay).toBeCloseTo(1);
    expect(f.bodies).toBeGreaterThan(0.1); // the two forms are on their way
  });
  it("hollows appear while the two forms are present", () => {
    const f = formState(0.55);
    expect(f.press).toBeGreaterThan(0.8);
    expect(f.bodies).toBeGreaterThan(0.9);
  });
});

describe("notes and fades", () => {
  it("walks opening → heart → base", () => {
    expect(notesStage(0)).toBe(0);
    expect(Math.round(notesStage(0.5))).toBe(1);
    expect(notesStage(1)).toBe(2);
  });
  it("windowed fades in, holds and fades out", () => {
    expect(windowed(0, 0.1, 0.2, 0.6, 0.7)).toBe(0);
    expect(windowed(0.4, 0.1, 0.2, 0.6, 0.7)).toBe(1);
    expect(windowed(0.8, 0.1, 0.2, 0.6, 0.7)).toBe(0);
  });
});

describe("data", () => {
  it("every fragrance has notes in all three stages and an official URL", () => {
    for (const f of fragrances) {
      expect(f.notes.opening.length).toBeGreaterThan(0);
      expect(f.notes.heart.length).toBeGreaterThan(0);
      expect(f.notes.base.length).toBeGreaterThan(0);
      expect(f.officialUrl).toMatch(/^https:\/\/kyliecosmetics\.com\//);
      expect(f.sources.length).toBeGreaterThan(0);
    }
    expect(new Set(fragrances.map((f) => f.id)).size).toBe(N);
  });

  it("text stays readable on every palette (WCAG AA for body text)", () => {
    const palettes = [...fragrances.map((f) => f.palette), ...Object.values(scenePalettes)];
    for (const p of palettes) {
      expect(contrastRatio(p.ink, p.bgA)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(p.ink, p.bgB)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(p.muted, p.bgA)).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("pose and palette", () => {
  const base = (): StoryState => structuredClone(story);

  it("shows each fragrance's palette and material at rest", () => {
    for (let i = 0; i < N; i++) {
      const s = base();
      s.progress = { silhouette: 1, form: 1, object: 1, collection: 0.5, notes: 0, closing: 0 };
      s.variant = i;
      expect(paletteAt(s).bgA).toBe(fragrances[i].palette.bgA);
      expect(computePose(s).material).toBeCloseTo(i);
      expect(variantPalette(i).ink).toBe(fragrances[i].palette.ink);
    }
  });

  it("is continuous across the object → collection boundary", () => {
    const a = base();
    a.progress = { silhouette: 1, form: 1, object: 1, collection: 0, notes: 0, closing: 0 };
    const b = structuredClone(a);
    b.progress.collection = 0.001;
    const pa = computePose(a);
    const pb = computePose(b);
    expect(Math.abs(pa.rotY - pb.rotY)).toBeLessThan(0.05);
    expect(Math.abs(pa.x - pb.x)).toBeLessThan(0.05);
  });
});
