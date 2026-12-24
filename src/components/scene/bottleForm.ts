import * as THREE from "three";

/**
 * Procedural model of the COSMIC bottle. The front outline is measured from a public
 * product photograph (numbers only, see MEASURED); depth, hollows and materials are our
 * own estimate. No image, texture, mesh or code from any official asset is used or shipped.
 *
 * Two shapes share one vertex grid so they can morph: a clay lump and the bottle.
 * Pressure hollows ("dimples") are stored as an offset field applied with `press`.
 */

const SEG_U = 120; // around the axis
const SEG_V = 128; // along the profile

/**
 * Front silhouette of the 50 ml bottle, measured on 2026-12-24 from the official product
 * photograph of Cosmic Intense (same mould, opaque red, so the outline segments cleanly):
 * 97 rows, bottom → top, total height normalised to 1. Each row: [half-width, axis offset].
 * Only these measurements are kept — the photograph itself is not stored or shipped.
 * Rows 0–70 are the body (up to the neck seam), rows 70–96 the sphere cap.
 */
const MEASURED: [number, number][] = [
  [0.1224, 0.0117], [0.129, 0.0109], [0.1334, 0.0124], [0.1385, 0.0131], [0.145, 0.0138],
  [0.1501, 0.0146], [0.1567, 0.0138], [0.1625, 0.0124], [0.1684, 0.0124], [0.1749, 0.0117],
  [0.1808, 0.0117], [0.1873, 0.0109], [0.1931, 0.0095], [0.1968, 0.0087], [0.2019, 0.008],
  [0.2063, 0.008], [0.2106, 0.0066], [0.215, 0.0066], [0.2194, 0.0066], [0.223, 0.0058],
  [0.2259, 0.0058], [0.2296, 0.0051], [0.2325, 0.0051], [0.2354, 0.0051], [0.2391, 0.0044],
  [0.242, 0.0044], [0.2434, 0.0044], [0.2456, 0.0051], [0.2471, 0.0051], [0.2485, 0.0051],
  [0.2493, 0.0058], [0.25, 0.0066], [0.25, 0.008], [0.2493, 0.0087], [0.2485, 0.0095],
  [0.2471, 0.0109], [0.2456, 0.0124], [0.2427, 0.0138], [0.2391, 0.0146], [0.2369, 0.0153],
  [0.2332, 0.016], [0.2296, 0.0168], [0.2252, 0.0168], [0.2216, 0.016], [0.2172, 0.0146],
  [0.2106, 0.0124], [0.2063, 0.0095], [0.2004, 0.0066], [0.1968, 0.0058], [0.1939, 0.0044],
  [0.1902, 0.0022], [0.1873, 0.0007], [0.1844, -0.0007], [0.1815, -0.0022], [0.1786, -0.0036],
  [0.1764, -0.0044], [0.1735, -0.0058], [0.1698, -0.0066], [0.1662, -0.0073], [0.1625, -0.0095],
  [0.1582, -0.0095], [0.1545, -0.0102], [0.1501, -0.0102], [0.1472, -0.0087], [0.1436, -0.008],
  [0.1392, -0.0066], [0.1334, -0.0051], [0.1268, -0.0029], [0.1181, -0.0015], [0.1071, 0.0007],
  [0.1006, 0], [0.1115, 0.0007], [0.1188, 0.0007], [0.1276, 0.0007], [0.1348, 0.0007],
  [0.1399, 0], [0.145, 0.0007], [0.1487, 0], [0.1516, 0], [0.1531, 0],
  [0.1545, 0], [0.1545, 0], [0.1545, 0], [0.1538, 0.0007], [0.1531, 0],
  [0.1509, 0.0007], [0.148, 0.0007], [0.1436, 0.0007], [0.1392, 0.0007], [0.1334, 0.0007],
  [0.1261, 0.0007], [0.1181, 0], [0.1086, 0.0007], [0.0955, 0.0007], [0.0809, 0.0007],
  [0.0612, 0.0015], [0.0058, 0.0029],
];
const ROWS = MEASURED.length - 1;
const NECK_ROW = 70;

/**
 * Pixel-quantised rows ripple in reflections: smooth each part (body / cap) separately with
 * a small Gaussian kernel so the seam stays crisp. Ends are kept as measured.
 */
function smoothRows(from: number, to: number, sigma = 2.2): [number, number][] {
  const out: [number, number][] = [];
  const reach = Math.ceil(sigma * 2.5);
  for (let i = from; i <= to; i++) {
    let w = 0;
    let a = 0;
    let b = 0;
    for (let k = -reach; k <= reach; k++) {
      const j = Math.min(to, Math.max(from, i + k));
      const g = Math.exp(-(k * k) / (2 * sigma * sigma));
      w += g;
      a += MEASURED[j][0] * g;
      b += MEASURED[j][1] * g;
    }
    out.push([a / w, b / w]);
  }
  return out;
}
const BODY_ROWS = smoothRows(0, NECK_ROW);
const CAP_ROWS = smoothRows(NECK_ROW, ROWS, 1.2);

/** World height of the whole object (body + cap). */
export const TOTAL_HEIGHT = 2.2;
export const NECK_TOP = (NECK_ROW / ROWS) * TOTAL_HEIGHT;
/** Front-to-back depth relative to width (not measurable from a front view: estimated from side photos). */
const DEPTH = 0.84;

/** Pressure hollows sit on the front and back faces so the measured front outline is preserved. */
export const DIMPLES = [
  { phi: Math.PI / 2 - 0.35, y: 0.62, radius: 0.24, depth: 0.075 },
  { phi: -Math.PI / 2 + 0.4, y: 0.48, radius: 0.27, depth: 0.08 },
  { phi: Math.PI / 2 + 0.55, y: 0.98, radius: 0.15, depth: 0.04 },
];

interface ProfilePoint {
  r: number;
  y: number;
  lean: number;
}

/** Body profile: measured rows, rounded into a closed base and a closed neck top. */
function bodyProfile(): ProfilePoint[] {
  const H = TOTAL_HEIGHT;
  const pts: THREE.Vector3[] = [new THREE.Vector3(0, 0, MEASURED[0][1] * H)];
  pts.push(new THREE.Vector3(MEASURED[0][0] * H * 0.72, 0.004, MEASURED[0][1] * H));
  for (let i = 0; i <= NECK_ROW; i += i < 6 || i > NECK_ROW - 6 ? 1 : 2) {
    const [hw, off] = BODY_ROWS[i];
    const y = (i / ROWS) * H;
    // the photo base is cut by the floor: soften the first rows into a rounded foot
    const foot = i < 4 ? 0.035 * (1 - i / 4) : 0;
    pts.push(new THREE.Vector3(hw * H - foot, y + (i === 0 ? 0.03 : 0), off * H));
  }
  const [nw, noff] = BODY_ROWS[NECK_ROW];
  pts.push(new THREE.Vector3(nw * H * 0.55, NECK_TOP + 0.004, noff * H));
  pts.push(new THREE.Vector3(0, NECK_TOP + 0.006, noff * H));
  // z of the vector carries the lean while sampling the curve
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  return curve.getSpacedPoints(SEG_V).map((p) => ({ r: Math.max(0, p.x), y: p.y, lean: p.z }));
}

/**
 * Starting form: the thrown clay vase seen in the widely shared pottery-studio clip (narrow foot,
 * broad shoulder, small mouth). Used only as an inspiration for the morph — see docs/research.md.
 */
function vaseProfile(): { r: number; y: number }[] {
  const pts = [
    [0, 0], [0.26, 0.004], [0.34, 0.08], [0.47, 0.42], [0.58, 0.82], [0.6, 1.0],
    [0.52, 1.24], [0.32, 1.44], [0.2, 1.53], [0.21, 1.6], [0.12, 1.61], [0, 1.6],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.SplineCurve(pts).getSpacedPoints(SEG_V).map((p) => ({ r: Math.max(0, p.x), y: p.y }));
}

/** Cap: lathe of the measured orb rows, sitting on the neck seam (local origin = seam). */
export function createCapGeometry(): THREE.BufferGeometry {
  const H = TOTAL_HEIGHT;
  const pts = [new THREE.Vector2(0, 0)];
  for (let i = NECK_ROW; i <= ROWS; i++) {
    pts.push(new THREE.Vector2(Math.max(0.0001, CAP_ROWS[i - NECK_ROW][0] * H), ((i - NECK_ROW) / ROWS) * H));
  }
  pts.push(new THREE.Vector2(0.0001, ((ROWS - NECK_ROW) / ROWS) * H + 0.002));
  const curve = new THREE.SplineCurve(pts);
  const geo = new THREE.LatheGeometry(curve.getSpacedPoints(64), 72);
  geo.scale(1, 1, DEPTH * 1.06);
  return geo;
}
/** World y of the seam between body and cap. */
export const CAP_BASE_Y = NECK_TOP;

const wrapAngle = (a: number) => {
  let x = a;
  while (x > Math.PI) x -= Math.PI * 2;
  while (x < -Math.PI) x += Math.PI * 2;
  return x;
};

/** cheap deterministic 3D "noise" from layered sines — enough for organic irregularity */
function organic(x: number, y: number, z: number): number {
  return (
    0.55 * Math.sin(1.7 * x + 2.1 * y + 0.3) * Math.sin(1.3 * z + 0.9 * y + 1.1) +
    0.3 * Math.sin(3.1 * y + 2.3 * x - 1.1 * z) +
    0.15 * Math.sin(5.3 * z - 4.1 * y + 0.7 * x)
  );
}

export class BottleForm {
  readonly geometry: THREE.BufferGeometry;
  private bottle: Float32Array;
  private clay: Float32Array;
  private hollow: Float32Array;
  private pos: Float32Array;
  /** true once the scanned body (adoptMesh) replaced the procedural one */
  scanned = false;
  private lastMorph = -1;
  private lastPress = -1;

  constructor() {
    const ring = SEG_U;
    const rows = SEG_V + 1;
    const count = ring * rows;
    this.bottle = new Float32Array(count * 3);
    this.clay = new Float32Array(count * 3);
    this.hollow = new Float32Array(count * 3);
    this.pos = new Float32Array(count * 3);

    const profile = bodyProfile();
    const vase = vaseProfile();
    const sz = DEPTH;

    for (let j = 0; j < rows; j++) {
      const { r, y, lean } = profile[j];
      const { r: clayR, y: clayY } = vase[j];
      const wall = Math.min(1, clayR * 4); // fade irregularity out at foot and mouth
      const bodyW = smooth(0.03, 0.2, y) * (1 - smooth(1.2, 1.45, y));

      for (let i = 0; i < ring; i++) {
        const phi = (Math.PI * 2 * i) / ring;
        const cx = Math.cos(phi);
        const cz = Math.sin(phi);
        const k = (j * ring + i) * 3;

        // bottle: measured front outline (x), estimated depth (z), measured axis lean,
        // a faint organic irregularity on the back half only so the front contour stays true
        const back = Math.max(0, -cz);
        const n = organic(cx * r * 2, y * 1.6, cz * r * 2) * 0.012 * bodyW * back;
        const br = r + n;
        this.bottle[k] = br * cx + lean;
        this.bottle[k + 1] = y;
        this.bottle[k + 2] = br * cz * sz;

        // clay: lumpy, heavier irregularity, flattened where it rests
        const cn = organic(cx * 1.4 + 3, clayY * 1.9, cz * 1.4 - 2) * 0.03 * wall;
        const cr = clayR + cn;
        this.clay[k] = cr * cx;
        this.clay[k + 1] = clayY;
        this.clay[k + 2] = cr * cz;

        // hollows: inward offset field (full depth); measured on the bottle surface
        let ox = 0;
        let oz = 0;
        let oy = 0;
        for (const d of DIMPLES) {
          const arc = wrapAngle(phi - d.phi) * Math.max(r, 0.2);
          const dy = y - d.y;
          const w = Math.exp(-(arc * arc + dy * dy) / (d.radius * d.radius)) * bodyW;
          ox -= cx * d.depth * w;
          oz -= cz * d.depth * w * sz;
          oy += dy * 0.04 * w;
        }
        this.hollow[k] = ox;
        this.hollow[k + 1] = oy;
        this.hollow[k + 2] = oz;
      }
    }

    const index: number[] = [];
    for (let j = 0; j < SEG_V; j++) {
      for (let i = 0; i < ring; i++) {
        const a = j * ring + i;
        const b = j * ring + ((i + 1) % ring);
        const c = (j + 1) * ring + i;
        const d = (j + 1) * ring + ((i + 1) % ring);
        index.push(a, c, b, b, c, d);
      }
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    this.geometry.setIndex(index);
    this.update(1, 1);

  }

  /**
   * Swap the procedural body for the image-to-3D mesh (normalised: base y=0, height 1, centred).
   * The scan is split into a smooth pre-press form and its dents, so the embrace still presses
   * the hollows in; the clay vase target is found per vertex by height and angle.
   */
  adoptMesh(raw: Float32Array, index: Uint32Array, rotationY = 0) {
    const n = raw.length / 3;
    const scan = new Float32Array(raw.length);
    const c = Math.cos(rotationY);
    const s = Math.sin(rotationY);
    for (let v = 0; v < n; v++) {
      const x = raw[v * 3] * NECK_TOP;
      const z = raw[v * 3 + 2] * NECK_TOP;
      scan[v * 3] = x * c - z * s;
      scan[v * 3 + 1] = raw[v * 3 + 1] * NECK_TOP;
      scan[v * 3 + 2] = x * s + z * c;
    }

    // low-pass (Taubin) copy = the form before it was pressed
    const nbr: number[][] = Array.from({ length: n }, () => []);
    for (let t = 0; t < index.length; t += 3) {
      const a = index[t], b = index[t + 1], d = index[t + 2];
      nbr[a].push(b, d);
      nbr[b].push(a, d);
      nbr[d].push(a, b);
    }
    let smoothPos = Float32Array.from(scan);
    const pass = (lambda: number) => {
      const next = Float32Array.from(smoothPos);
      for (let v = 0; v < n; v++) {
        const list = nbr[v];
        if (!list.length) continue;
        let x = 0, y = 0, z = 0;
        for (const u of list) {
          x += smoothPos[u * 3];
          y += smoothPos[u * 3 + 1];
          z += smoothPos[u * 3 + 2];
        }
        const k = list.length;
        next[v * 3] += lambda * (x / k - smoothPos[v * 3]);
        next[v * 3 + 1] += lambda * (y / k - smoothPos[v * 3 + 1]);
        next[v * 3 + 2] += lambda * (z / k - smoothPos[v * 3 + 2]);
      }
      smoothPos = next;
    };
    for (let i = 0; i < 45; i++) {
      pass(0.6);
      pass(-0.63);
    }

    // widest smoothed radius per height band, to map each vertex onto the vase
    const BANDS = 64;
    const bandR = new Float32Array(BANDS);
    const band = (y: number) => Math.min(BANDS - 1, Math.max(0, Math.floor((y / NECK_TOP) * BANDS)));
    for (let v = 0; v < n; v++) {
      const r = Math.hypot(smoothPos[v * 3], smoothPos[v * 3 + 2]);
      const b = band(smoothPos[v * 3 + 1]);
      bandR[b] = Math.max(bandR[b], r);
    }
    const vase = vaseProfile();
    const vaseTop = vase[vase.length - 1].y;
    const vaseR = (y: number) => {
      // widest vase radius at that height (profile rises monotonically except at the lip)
      let best = 0;
      for (let j = 1; j < vase.length; j++) {
        const a = vase[j - 1], b = vase[j];
        if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) best = Math.max(best, a.r + ((y - a.y) / (b.y - a.y)) * (b.r - a.r));
      }
      return best;
    };

    const clay = new Float32Array(raw.length);
    const hollow = new Float32Array(raw.length);
    for (let v = 0; v < n; v++) {
      const k = v * 3;
      const x = smoothPos[k], y = smoothPos[k + 1], z = smoothPos[k + 2];
      const r = Math.hypot(x, z);
      const R = Math.max(bandR[band(y)], 1e-4);
      const yv = (y / NECK_TOP) * vaseTop;
      const cr = vaseR(yv) * Math.min(1, r / R);
      const phi = Math.atan2(z, x);
      clay[k] = Math.cos(phi) * cr;
      clay[k + 1] = yv;
      clay[k + 2] = Math.sin(phi) * cr;
      hollow[k] = scan[k] - x;
      hollow[k + 1] = scan[k + 1] - y;
      hollow[k + 2] = scan[k + 2] - z;
    }

    this.bottle = smoothPos;
    this.clay = clay;
    this.hollow = hollow;
    this.pos = new Float32Array(raw.length);
    this.geometry.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    this.geometry.setIndex(new THREE.BufferAttribute(index, 1));
    this.scanned = true;
    const m = this.lastMorph < 0 ? 1 : this.lastMorph;
    const p = this.lastPress < 0 ? 1 : this.lastPress;
    this.lastMorph = this.lastPress = -1;
    this.update(m, p);
  }

  /** morph: 0 clay → 1 bottle. press: depth of the hollows 0..1 */
  update(morph: number, press: number) {
    if (Math.abs(morph - this.lastMorph) < 1e-4 && Math.abs(press - this.lastPress) < 1e-4) return false;
    this.lastMorph = morph;
    this.lastPress = press;
    const { bottle, clay, hollow, pos } = this;
    for (let k = 0; k < pos.length; k++) {
      pos[k] = clay[k] + (bottle[k] - clay[k]) * morph + hollow[k] * press;
    }
    const attr = this.geometry.getAttribute("position") as THREE.BufferAttribute;
    attr.needsUpdate = true;
    this.geometry.computeVertexNormals();
    this.geometry.computeBoundingSphere();
    return true;
  }

  dispose() {
    this.geometry.dispose();
  }
}

function smooth(e0: number, e1: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/** Outward direction of a hollow, used to aim the two abstract bodies. */
export function hollowDirection(index: number) {
  const d = DIMPLES[index];
  return new THREE.Vector3(Math.cos(d.phi), 0, Math.sin(d.phi)).normalize();
}
