import * as THREE from "three";

/**
 * A product photograph turned into a smooth solid ("inflated" cut-out).
 *
 * The cut-out's alpha gives the silhouette; a distance field of that silhouette gives a
 * rounded height profile (flat in the middle, curving to zero at the rim). The front surface
 * is displaced forward by that height and a mirrored back surface backward, so the two meet
 * at the rim. Turned up to ~55° it reads as a real, rounded bottle: no edge-on line and no
 * stacked layers. The photo itself is never altered, only projected onto that surface.
 *
 * `form` drives a fill: the bottle fills with light from the base up, like liquid (0 = empty, 1 = whole).
 * The silhouette is cut with a soft, pixel-wide ramp on the photo's alpha, so its edges stay smooth as it turns.
 */

/** grid resolution across the width (height follows the photo's aspect) */
const GRID = 110;
/** half-depth of the solid as a fraction of its width (total depth ≈ 2×) */
const HALF_DEPTH = 0.2;
/** how far in from the rim the surface keeps curving, as a fraction of the width */
const ROUND = 0.3;

const geoCache = new WeakMap<THREE.Texture, { geo: THREE.BufferGeometry; aspect: number; neck: number }>();

function buildGeometry(tex: THREE.Texture) {
  const hit = geoCache.get(tex);
  if (hit) return hit;
  const img = tex.image as CanvasImageSource & { width: number; height: number };
  const aspect = img.width / img.height;
  const gw = GRID;
  const gh = Math.max(8, Math.round(GRID / aspect));

  // sample alpha on the grid
  const cv = document.createElement("canvas");
  cv.width = gw + 1;
  cv.height = gh + 1;
  const ctx = cv.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, gw + 1, gh + 1);
  const data = ctx.getImageData(0, 0, gw + 1, gh + 1).data;
  const W = gw + 1;
  const H = gh + 1;
  const inside = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) inside[i] = data[i * 4 + 3] > 150 ? 1 : 0;

  // two-pass chamfer distance to the outside (in grid cells)
  const INF = 1e9;
  const d = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) d[i] = inside[i] ? INF : 0;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : d[y * W + x]);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!d[i]) continue;
      d[i] = Math.min(d[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.414, at(x + 1, y - 1) + 1.414);
    }
  for (let y = H - 1; y >= 0; y--)
    for (let x = W - 1; x >= 0; x--) {
      const i = y * W + x;
      if (!d[i]) continue;
      d[i] = Math.min(d[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.414, at(x - 1, y + 1) + 1.414);
    }

  // rounded profile, lightly smoothed so the surface has no facets
  const R = ROUND * gw;
  let h = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const t = Math.min(d[i] / R, 1);
    h[i] = Math.sqrt(Math.max(0, 1 - (1 - t) * (1 - t)));
  }
  for (let pass = 0; pass < 2; pass++) {
    const o = new Float32Array(W * H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        let s = 0;
        let n = 0;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx;
            const yy = y + dy;
            if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
            s += h[yy * W + xx];
            n++;
          }
        o[y * W + x] = inside[y * W + x] ? s / n : 0;
      }
    h = o;
  }

  // front + back grids; geometry spans x∈[-.5,.5], y∈[0,1], z in units of width
  const count = W * H;
  const pos = new Float32Array(count * 2 * 3);
  const uv = new Float32Array(count * 2 * 2);
  for (let side = 0; side < 2; side++)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        const v = side * count + i;
        pos[v * 3] = x / gw - 0.5;
        pos[v * 3 + 1] = 1 - y / gh;
        pos[v * 3 + 2] = (side ? -1 : 1) * h[i] * HALF_DEPTH;
        uv[v * 2] = x / gw;
        uv[v * 2 + 1] = 1 - y / gh;
      }
  const front: number[] = [];
  const back: number[] = [];
  for (let y = 0; y < gh; y++)
    for (let x = 0; x < gw; x++) {
      const a = y * W + x;
      const b = a + 1;
      const c = a + W;
      const e = c + 1;
      // skip cells entirely outside the silhouette
      if (!inside[a] && !inside[b] && !inside[c] && !inside[e]) continue;
      front.push(a, c, b, b, c, e);
      back.push(count + a, count + b, count + c, count + b, count + e, count + c);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setIndex([...back, ...front]);
  geo.addGroup(0, back.length, 0);
  geo.addGroup(back.length, front.length, 1);
  geo.computeVertexNormals();
  // the neck: the narrowest row between the shoulders and the cap (v measured from the base)
  let neck = 0.7;
  let narrow = Infinity;
  for (let y = Math.round(gh * 0.15); y < Math.round(gh * 0.5); y++) {
    let w = 0;
    for (let x = 0; x < W; x++) w += inside[y * W + x];
    if (w > 2 && w < narrow) {
      narrow = w;
      neck = 1 - y / gh;
    }
  }
  const entry = { geo, aspect, neck };
  geoCache.set(tex, entry);
  return entry;
}

/** soft shading from the surface normal + the liquid fill, injected into a basic material */
type Uniforms = { uForm: { value: number }; uShade: { value: number }; uClip: { value: THREE.Vector2 } };

function patch(mat: THREE.MeshBasicMaterial, uniforms: Uniforms, cut: number) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uForm = uniforms.uForm;
    shader.uniforms.uShade = uniforms.uShade;
    shader.uniforms.uClip = uniforms.uClip;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vN;\nvarying vec2 vGrain;\nvarying float vV;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvN = normalize(normalMatrix * normal);\nvGrain = uv * vec2(90.0, 140.0);\nvV = uv.y;",
      );
    shader.fragmentShader = shader.fragmentShader
      // cut on the photo's own alpha (not the fade opacity), with a one-pixel ramp instead of a hard edge
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
float aMask = sampledDiffuseColor.a;
float aw = max(fwidth(aMask), 0.02);
float aCut = smoothstep(${cut.toFixed(2)} - aw, ${cut.toFixed(2)} + aw, aMask);
if (aCut <= 0.0 || vV < uClip.x || vV > uClip.y) discard;
diffuseColor.a = diffuseColor.a / max(aMask, 0.001) * aCut;`,
      )
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vN;
varying vec2 vGrain;
varying float vV;
uniform vec2 uClip;
uniform float uForm;
uniform float uShade;`,
      )
      .replace(
        "#include <dithering_fragment>",
        `#include <dithering_fragment>
// liquid fill: a soft, gently rippling surface rises from the base
float line = uForm * 1.16 - 0.08;
float wave = sin(vGrain.x * 0.075 + uForm * 9.0) * 0.012;
float fillK = 1.0 - smoothstep(line - 0.05, line + 0.05, vV + wave);
if (fillK <= 0.001) discard;
gl_FragColor.a *= fillK;
gl_FragColor.rgb += fillK * (1.0 - fillK) * 4.0 * vec3(1.0, 0.9, 0.92) * 0.22 * (1.0 - step(0.999, uForm));
float facing = clamp(abs(vN.z), 0.0, 1.0);
gl_FragColor.rgb *= mix(1.0, 0.68 + 0.32 * facing, uShade);
gl_FragColor.rgb += pow(1.0 - facing, 3.0) * 0.12 * uShade;`,
      );
  };
  mat.customProgramCacheKey = () => `photo-solid-${cut}`;
}

export function makePhotoSolid() {
  const uniforms: Uniforms = { uForm: { value: 1 }, uShade: { value: 1 }, uClip: { value: new THREE.Vector2(-1, 2) } };
  const back = new THREE.MeshBasicMaterial({
    transparent: true,
    toneMapped: false,
    depthWrite: false,
    opacity: 0,
    side: THREE.DoubleSide,
    color: new THREE.Color(0.66, 0.62, 0.64),
  });
  // a light alpha cut trims the cut-out's pale fringe, which would otherwise glow on dark backdrops
  const front = new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false, opacity: 0, side: THREE.DoubleSide });
  patch(back, uniforms, 0.6);
  patch(front, uniforms, 0.3);
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), [back, front]);
  mesh.renderOrder = 2;
  mesh.frustumCulled = false;
  const group = new THREE.Group();
  group.add(mesh);
  let map: THREE.Texture | null = null;
  let height = 1;
  return {
    group,
    /** draw `t` at world height `h`, base on y=0 */
    set(t: THREE.Texture, opacity: number, h: number, form = 1, backOpacity = 1) {
      if (map !== t || height !== h) {
        if (map !== t) {
          map = t;
          front.map = back.map = t;
          front.needsUpdate = back.needsUpdate = true;
          mesh.geometry = buildGeometry(t).geo;
        }
        height = h;
        const w = buildGeometry(t).aspect * h;
        mesh.scale.set(w, h, w);
      }
      front.opacity = opacity;
      back.opacity = opacity * backOpacity;
      uniforms.uForm.value = form;
      mesh.visible = opacity > 0.002 && form > 0.001;
    },
    /** draw only the band lo..hi of the photo's height (0 = base, 1 = top) */
    clip(lo: number, hi: number) {
      uniforms.uClip.value.set(lo, hi);
    },
    /** where the neck sits on the current photo (0..1 from the base) */
    get neck() {
      return map ? buildGeometry(map).neck : 0.7;
    },
    dispose() {
      front.dispose();
      back.dispose();
    },
  };
}
