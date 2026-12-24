import { describe, expect, it } from "vitest";
import { BottleForm, createCapGeometry, NECK_TOP, TOTAL_HEIGHT } from "@/components/scene/bottleForm";

const finite = (a: ArrayLike<number>) => Array.from(a).every(Number.isFinite);

describe("bottle geometry", () => {
  it("body positions are finite at every morph stage", () => {
    const f = new BottleForm();
    for (const [m, p] of [[0, 0], [0.5, 0.3], [1, 1]]) {
      f.update(m, p);
      expect(finite(f.geometry.getAttribute("position").array as Float32Array)).toBe(true);
    }
  });
  it("finished body spans base to neck, cap spans neck to top", () => {
    const f = new BottleForm();
    f.update(1, 0);
    f.geometry.computeBoundingBox();
    const b = f.geometry.boundingBox!;
    expect(b.min.y).toBeGreaterThanOrEqual(-0.01);
    expect(b.max.y).toBeCloseTo(NECK_TOP, 1);
    const cap = createCapGeometry();
    expect(finite(cap.getAttribute("position").array as Float32Array)).toBe(true);
    cap.computeBoundingBox();
    expect(NECK_TOP + cap.boundingBox!.max.y).toBeCloseTo(TOTAL_HEIGHT, 1);
  });
});
