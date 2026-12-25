import { fragrances, scenePalettes, type Palette } from "@/data/fragrances";
import { blendPair, formState, lerp, mixHex, smoothstep, type FormState } from "./timeline";
import type { StoryState } from "./story";

/**
 * Story state → targets for the 3D rig and the backdrop. Each scene's progress
 * saturates at 1 once passed, so composing them in order gives a continuous result
 * in both scroll directions (no jumps when crossing a section boundary).
 */

export interface Pose {
  rotY: number;
  tiltZ: number;
  x: number;
  y: number;
  scale: number;
  camX: number;
  camY: number;
  camZ: number;
  lookY: number;
  /** environment light intensity: low = the glass reads as a contour */
  env: number;
  /** continuous material index across fragrances (0..count-1) */
  material: number;
  form: FormState;
  /** visibility of the two extra bottles in the closing */
  trio: number;
  /** notes particles visibility */
  notes: number;
  notesStage: number;
  /** 0 = sculpted 3D form, 1 = the real product photograph (used throughout once it has loaded) */
  photo: number;
  /** the making: how far the sphere cap has lifted off the body (0..1) */
  lift: number;
  /** the closed bottle (product photograph) on screen: 0 while the portrait or the open bottle holds the stage */
  show: number;
  /** the making: the open bottle (body and sprayer) on screen, how full it is, and how high its cap floats */
  open: number;
  openFill: number;
  capRaise: number;
  /** how full the bottle is with light (1 = whole, towards 0 = empty to its base) */
  grain: number;
  /** the bottle has handed over to Cosmic's pink photograph (it is framed exactly over the photographed bottle, then fades) */
  still: number;
}

const TAU = Math.PI * 2;

/** keyframes over a 0..1 parameter, linearly interpolated with smooth easing */
function keyframes(t: number, frames: [number, number][]): number {
  if (t <= frames[0][0]) return frames[0][1];
  for (let i = 1; i < frames.length; i++) {
    const [t1, v1] = frames[i];
    const [t0, v0] = frames[i - 1];
    if (t <= t1) return lerp(v0, v1, smoothstep(t0, t1, t));
  }
  return frames[frames.length - 1][1];
}

/** Material swap happens in the middle of the turn, when the bottle is side-on. */
export const swapCurve = (t: number) => smoothstep(0.32, 0.68, t);

export function computePose(s: StoryState): Pose {
  const p = s.progress;
  const count = fragrances.length;
  const m = s.mobile;
  const calm = s.reducedMotion;

  const form = formState(p.form);

  // rotation: accumulates scene by scene
  let rotY = 0.45;
  rotY += p.silhouette * 0.5;
  rotY += p.form * 0.6;
  rotY += (calm ? 0.5 : TAU) * p.object;
  rotY += (calm ? 0 : TAU) * s.variant; // one full turn per fragrance change
  rotY += p.notes * 0.9;
  rotY += s.spin;

  // position
  const inCollection = smoothstep(0, 0.06, p.collection);
  const inNotes = smoothstep(0, 0.1, p.notes);
  const inClosing = smoothstep(0, 0.25, p.closing);

  // opening: the bottle floats beside the film, fades as the portrait arrives, and is centred by the making
  const toCentre = smoothstep(0.45, 0.95, p.silhouette);
  let x = lerp(m ? 0.78 : 2.85, 0, toCentre);
  let y = lerp(m ? -0.6 : 0.1, 0, toCentre);
  x = lerp(x, m ? 0 : 0.95, inCollection);
  y = lerp(y, m ? 0.42 : 0, inCollection);
  x = lerp(x, m ? 0 : 1.15, inNotes);
  y = lerp(y, m ? 0.6 : 0, inNotes);
  x = lerp(x, 0, inClosing);
  y = lerp(y, m ? 0.25 : -0.1, inClosing);
  // phones, the making: the open bottle sits lower, so its floating cap clears the title
  if (m) y -= 0.32 * smoothstep(0, 0.06, p.form) * (1 - smoothstep(0.9, 1, p.form));

  let scale = lerp(m ? 0.5 : 1.05, 1, toCentre);
  scale = lerp(scale, m ? 0.78 : 1, inCollection);
  scale = lerp(scale, m ? 0.62 : 0.86, inNotes);
  scale = lerp(scale, m ? 0.62 : 0.82, inClosing);

  // camera
  let camZ = lerp(m ? 10.4 : 8.6, m ? 9.4 : 7.4, smoothstep(0, 1, p.silhouette));
  let camY = 0.95;
  let lookY = 0.9;
  const inObject = smoothstep(0, 0.12, p.object) * (1 - smoothstep(0, 0.08, p.collection));
  const objZ = keyframes(p.object, [
    [0, m ? 6.2 : 4.4],
    [0.3, m ? 6.2 : 4.4],
    [0.42, m ? 6.6 : 4.8],
    [0.64, m ? 6.6 : 4.8],
    [0.86, m ? STILL_FRAME.mZ : STILL_FRAME.z],
  ]);
  const objY = keyframes(p.object, [
    [0, 1.7],
    [0.3, 1.7],
    [0.42, 0.75],
    [0.64, 0.75],
    [0.86, m ? STILL_FRAME.mY : STILL_FRAME.y],
  ]);
  const objLook = keyframes(p.object, [
    [0, 1.72],
    [0.3, 1.72],
    [0.42, 0.78],
    [0.64, 0.78],
    [0.86, m ? STILL_FRAME.mLook : STILL_FRAME.look],
  ]);
  camZ = lerp(camZ, objZ, inObject);
  camY = lerp(camY, objY, inObject);
  lookY = lerp(lookY, objLook, inObject);
  camZ = lerp(camZ, m ? 9.8 : 7.6, inCollection * (1 - inObject));
  camZ = lerp(camZ, m ? 10 : 8, inNotes);
  camZ = lerp(camZ, m ? 12.5 : 9.6, inClosing);
  camY = lerp(camY, 0.9, inClosing);

  // light: the silhouette starts as a contour and is revealed by the first gesture
  let env = lerp(0.34, 1.05, smoothstep(0.02, 0.7, p.silhouette));
  env = lerp(env, 0.75, form.clay);

  // material
  let material = 0;
  material = lerp(material, s.variant, inCollection);
  material = lerp(material, s.notesVariant, inNotes);
  material = lerp(material, 0, inClosing);

  return {
    rotY,
    tiltZ: lerp(lerp(-0.1, 0.04, toCentre), 0, inCollection) + (m ? 0 : 0.03 * inNotes),
    x,
    y,
    scale,
    camX: 0,
    camY,
    camZ,
    lookY,
    env,
    material,
    form,
    trio: smoothstep(0.05, 0.55, p.closing),
    notes: smoothstep(0.02, 0.14, p.notes) * (1 - smoothstep(0.92, 1, p.notes)),
    notesStage: s.notesStage,
    photo: 1,
    // the closed bottle's own cap never lifts: the making uses the official photograph of the open bottle
    lift: 0,
    // the closed bottle stays out through Cosmic's photograph and 2.0 (its trio), and fills again for Intense
    grain: 1 - inCollection * (1 - smoothstep(0, 0.06, p.notes)) * (1 - smoothstep(1.3, 1.75, s.variant)),
    still: handOver(s),
    show: Math.max(1 - smoothstep(0.16, 0.28, p.silhouette), smoothstep(0.86, 0.95, p.form)),
    open: smoothstep(0, 0.04, p.form) * (1 - smoothstep(0.86, 0.95, p.form)),
    openFill: smoothstep(0.02, 0.38, p.form),
    capRaise: 1 - smoothstep(0.55, 0.84, p.form),
  };
}

/**
 * How much of the screen the official campaign media covers (0..1): the 2.0 film opens the page;
 * in the collection each fragrance has its own still or film; in the notes, 2.0 and Intense show
 * their "the scent" photographs. The WebGL backdrop thins out by the same amount.
 */
export function mediaCover(s: StoryState) {
  const p = s.progress;
  const photo = 1 - smoothstep(0.3, 0.46, p.silhouette);
  const inCollection = smoothstep(0, 0.05, p.collection) * (1 - smoothstep(0, 0.06, p.notes));
  const near = (i: number) => smoothstep(0, 1, Math.max(0, Math.min(1, 1 - Math.abs(s.variant - i) * 2.2)));
  const inNotes = smoothstep(0.02, 0.1, p.notes) * (1 - smoothstep(0.9, 1, p.notes));
  const notesOf = (i: number) => inNotes * (s.notesVariant === i ? 1 : 0);
  // after the film: Kylie holding Cosmic to the light, until the making begins
  const portrait = smoothstep(0.3, 0.46, p.silhouette) * (1 - smoothstep(0, 0.1, p.form));
  const beat = banner20(s);
  // backdrop layers, in DOM order:
  // [portrait, Cosmic pink still, 2.0 splash film, 2.0 banner, Intense film, 2.0 scent still, Intense paint still]
  const videos = [
    portrait,
    cosmicStill(s),
    inCollection * near(1) * 0.92 * (1 - beat),
    inCollection * near(1) * beat,
    inCollection * near(2) * 0.92,
    notesOf(1),
    notesOf(2),
  ];
  return { photo, videos, video: Math.max(...videos) };
}

/**
 * Camera at the end of the object scene: the bottle stands exactly where Cosmic's pink photograph shows it
 * (desktop: the photo fills the height, its bottle spans 15-84 % of it; phones: the photo is 44 vh tall at 43 %).
 */
const STILL_FRAME = { z: 5.58, y: 1.5, look: 1.175, mZ: 10.85, mY: 1.0, mLook: 0.78 };

/** The live bottle melts into the photograph: it fades once the photo is under it, and returns for Intense and the notes. */
function handOver(s: StoryState) {
  const p = s.progress;
  return smoothstep(0.86, 0.96, p.object) * (1 - smoothstep(1.3, 1.75, s.variant)) * (1 - smoothstep(0, 0.06, p.notes));
}

/** Cosmic's pink photograph: it takes over from the bottle at the end of the object scene and holds Cosmic's step. */
export function cosmicStill(s: StoryState) {
  const p = s.progress;
  const arrive = smoothstep(0.76, 0.9, p.object);
  const leave = Math.max(smoothstep(0.45, 0.85, s.variant), smoothstep(0, 0.06, p.notes));
  return arrive * (1 - leave);
}

/** 2.0's second beat in the collection: the launch portrait among bokeh takes over from the trio and the splash. */
export function banner20(s: StoryState) {
  return smoothstep(0.16, 0.44, s.steps[1] ?? 0);
}

/** The 2.0 trio (three bottles around the pen spray): while 2.0 rests in the collection, before its second beat. */
export function trioShow(s: StoryState) {
  const p = s.progress;
  const inCollection = smoothstep(0.02, 0.08, p.collection) * (1 - smoothstep(0, 0.05, p.notes));
  // the trio leaves early in the crossfade, so the bottles are gone before the portrait fills the screen
  return inCollection * smoothstep(0.62, 0.92, 1 - Math.abs(s.variant - 1)) * (1 - smoothstep(0.1, 0.26, s.steps[1] ?? 0));
}

/** Variant palette for a continuous index, swapping in step with the material. */
export function variantPalette(value: number): Palette {
  const { a, b, t } = blendPair(value, fragrances.length);
  return mixPalette(fragrances[a].palette, fragrances[b].palette, swapCurve(t));
}

export function mixPalette(a: Palette, b: Palette, t: number): Palette {
  return {
    bgA: mixHex(a.bgA, b.bgA, t),
    bgB: mixHex(a.bgB, b.bgB, t),
    glow: mixHex(a.glow, b.glow, t),
    ink: mixHex(a.ink, b.ink, t),
    muted: mixHex(a.muted, b.muted, t),
    accent: mixHex(a.accent, b.accent, t),
  };
}

export function paletteAt(s: StoryState): Palette {
  const p = s.progress;
  let pal = scenePalettes.velvet;
  pal = mixPalette(pal, scenePalettes.matter, smoothstep(0, 0.14, p.form));
  pal = mixPalette(pal, scenePalettes.studio, smoothstep(0, 0.12, p.object));
  pal = mixPalette(pal, variantPalette(s.variant), smoothstep(0, 0.05, p.collection));
  pal = mixPalette(pal, variantPalette(s.notesVariant), smoothstep(0, 0.08, p.notes));
  pal = mixPalette(pal, scenePalettes.closing, smoothstep(0, 0.2, p.closing));
  return pal;
}
