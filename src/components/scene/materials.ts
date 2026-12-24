import * as THREE from "three";
import { clayMaterial, fragrances, type MaterialParams } from "@/data/fragrances";
import { blendPair } from "@/lib/timeline";
import { swapCurve } from "@/lib/pose";

interface Resolved {
  color: THREE.Color;
  metalness: number;
  roughness: number;
  transmission: number;
  thickness: number;
  clearcoat: number;
  iridescence: number;
  attenuationColor: THREE.Color;
  liquid: number;
  liquidColor: THREE.Color;
  capColor: THREE.Color;
  capMetalness: number;
  capRoughness: number;
}

const toResolved = (m: MaterialParams): Resolved => ({
  ...m,
  color: new THREE.Color(m.color),
  attenuationColor: new THREE.Color(m.attenuationColor),
  liquidColor: new THREE.Color(m.liquidColor),
  capColor: new THREE.Color(m.capColor),
});

const VARIANTS = fragrances.map((f) => toResolved(f.material));
const CLAY = toResolved(clayMaterial);
const NUM_KEYS = [
  "metalness",
  "roughness",
  "transmission",
  "thickness",
  "clearcoat",
  "iridescence",
  "liquid",
  "capMetalness",
  "capRoughness",
] as const;
const COLOR_KEYS = ["color", "attenuationColor", "liquidColor", "capColor"] as const;

function mixInto(out: Resolved, a: Resolved, b: Resolved, t: number) {
  for (const k of NUM_KEYS) out[k] = a[k] + (b[k] - a[k]) * t;
  for (const k of COLOR_KEYS) out[k].copy(a[k]).lerp(b[k], t);
}

export function createResolved(): Resolved {
  return toResolved(fragrances[0].material);
}

/** Blend the variant looks for a continuous index, then pull towards clay. */
export function resolveMaterial(out: Resolved, value: number, clay: number) {
  const { a, b, t } = blendPair(value, VARIANTS.length);
  mixInto(out, VARIANTS[a], VARIANTS[b], swapCurve(t));
  if (clay > 0) mixInto(out, out, CLAY, clay);
  return out;
}

export function variantResolved(index: number) {
  return VARIANTS[index];
}

export function applyBody(mat: THREE.MeshPhysicalMaterial, r: Resolved) {
  mat.color.copy(r.color);
  mat.metalness = r.metalness;
  mat.roughness = r.roughness;
  // keep transmission a clean 0 when opaque so three can use the cheaper program
  mat.transmission = r.transmission < 0.02 ? 0 : r.transmission;
  mat.thickness = r.thickness;
  mat.clearcoat = r.clearcoat;
  mat.clearcoatRoughness = 0.08;
  mat.iridescence = r.iridescence < 0.02 ? 0 : r.iridescence;
  mat.attenuationColor.copy(r.attenuationColor);
}

export function applyCap(mat: THREE.MeshPhysicalMaterial, r: Resolved) {
  mat.color.copy(r.capColor);
  mat.metalness = r.capMetalness;
  mat.roughness = r.capRoughness;
}
