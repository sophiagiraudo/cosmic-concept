"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { fragrances } from "@/data/fragrances";
import { story } from "@/lib/story";
import { computePose, mediaCover, paletteAt, trioShow } from "@/lib/pose";
import { clamp, smoothstep } from "@/lib/timeline";
import { BottleForm, CAP_BASE_Y, createCapGeometry, hollowDirection, TOTAL_HEIGHT } from "./bottleForm";
import { Ingredients } from "./Ingredients";
import { Warmup } from "./Warmup";
import { makePhotoSolid } from "./photoSolid";
import { applyBody, applyCap, createResolved, resolveMaterial, variantResolved } from "./materials";
import { asset } from "@/lib/asset";

const damp = THREE.MathUtils.damp;
/** ?debug=noiris,opaque — isolates rendering issues during QA */
const DEBUG = typeof location !== "undefined" ? new URLSearchParams(location.search).get("debug") ?? "" : "";

/* ---------------------------------------------------------------- backdrop */

const backdropVert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }
`;
const backdropFrag = /* glsl */ `
  uniform vec3 uA; uniform vec3 uB; uniform vec3 uGlow; uniform float uAspect; uniform float uTime; uniform float uAlpha;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec3 col = mix(uA, uB, smoothstep(0.0, 1.0, 1.0 - vUv.y));
    vec2 p = vUv - vec2(0.5, 0.56); p.x *= uAspect;
    float g = exp(-dot(p, p) * 3.2);
    col = mix(col, uGlow, g * 0.75);
    // soft diagonal light falloff, like a window off-frame
    float band = smoothstep(0.0, 0.9, sin((vUv.x * uAspect + vUv.y) * 2.2 + 0.6) * 0.5 + 0.5);
    col *= 0.94 + band * 0.08;
    // grain lives in a CSS layer: inside WebGL it would leak into the glass refraction
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
    // where campaign media shows through, the backdrop thins out (premultiplied alpha)
    gl_FragColor *= uAlpha;
  }
`;

function Backdrop() {
  const size = useThree((s) => s.size);
  const uniforms = useMemo(
    () => ({
      uA: { value: new THREE.Color() },
      uB: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uAspect: { value: 1 },
      uTime: { value: 0 },
      uAlpha: { value: 1 },
    }),
    [],
  );
  const target = useMemo(() => ({ a: new THREE.Color(), b: new THREE.Color(), g: new THREE.Color() }), []);
  // R3F copies the uniforms object onto the material: write numbers through the material itself
  const mat = useRef<THREE.ShaderMaterial>(null);
  useFrame((state, dt) => {
    const pal = paletteAt(story);
    target.a.set(pal.bgA);
    target.b.set(pal.bgB);
    target.g.set(pal.glow);
    const k = story.reducedMotion ? 1 : 1 - Math.exp(-dt * 5);
    uniforms.uA.value.lerp(target.a, k);
    uniforms.uB.value.lerp(target.b, k);
    uniforms.uGlow.value.lerp(target.g, k);
    uniforms.uAspect.value = size.width / Math.max(1, size.height);
    const media = mediaCover(story);
    const u = mat.current?.uniforms ?? uniforms;
    u.uAspect.value = size.width / Math.max(1, size.height);
    u.uTime.value = state.clock.elapsedTime;
    u.uAlpha.value = 1 - Math.max(media.photo, media.video);
  });
  return (
    <mesh frustumCulled={false} renderOrder={-1000}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={mat}
        vertexShader={backdropVert}
        fragmentShader={backdropFrag}
        uniforms={uniforms}
        depthWrite={false}
        depthTest={false}
      />
    </mesh>
  );
}

/* ---------------------------------------------------------------- studio */

/** Procedural studio light (no HDR download). On weak GPUs it is baked once instead of every frame. */
function Studio({ lowPower }: { lowPower: boolean }) {
  const key = useRef<THREE.Mesh>(null);
  const strip = useRef<THREE.Mesh>(null);
  const tint = useMemo(() => new THREE.Color(), []);
  useFrame(() => {
    const pal = paletteAt(story);
    tint.set(pal.glow);
    const m = strip.current?.material as THREE.MeshBasicMaterial | undefined;
    if (m) m.color.copy(tint).multiplyScalar(3.2);
    const k = key.current?.material as THREE.MeshBasicMaterial | undefined;
    if (k) k.color.set("#ffffff").lerp(tint, 0.25).multiplyScalar(2.6);
  });
  return (
    <Environment frames={lowPower ? 1 : Infinity} resolution={lowPower ? 64 : 128}>
      <Lightformer ref={key} form="rect" intensity={1} position={[0, 5, -1]} rotation-x={Math.PI / 2} scale={[7, 3, 1]} />
      <Lightformer ref={strip} form="rect" intensity={1} position={[-4, 1.2, 1.5]} rotation-y={Math.PI / 2} scale={[0.7, 6, 1]} />
      <Lightformer form="rect" intensity={2.2} position={[4, 1, 0.5]} rotation-y={-Math.PI / 2} scale={[0.5, 6, 1]} />
      <Lightformer form="ring" intensity={1.4} position={[0, 1.2, -6]} scale={3.5} />
      <Lightformer form="rect" intensity={0.55} position={[0, 0.6, 6]} scale={[5, 3, 1]} />
      {/* tall soft strips that give chrome and lacquer their long highlights */}
      <Lightformer form="rect" intensity={1.6} position={[-2.2, 1, 4]} rotation-y={Math.PI / 6} scale={[0.35, 5, 1]} />
      <Lightformer form="rect" intensity={1.2} position={[2.6, 1.2, 3.5]} rotation-y={-Math.PI / 5} scale={[0.25, 4, 1]} />
    </Environment>
  );
}

/* ---------------------------------------------------------------- stars (2.0 night) */

function Stars() {
  const ref = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const n = 1100;
    const p = new Float32Array(n * 3);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) {
      const u = rnd() * 2 - 1;
      const t = rnd() * Math.PI * 2;
      const r = 10 + rnd() * 8;
      const s = Math.sqrt(1 - u * u);
      p[i * 3] = r * s * Math.cos(t);
      p[i * 3 + 1] = r * u * 0.7 + 1;
      p[i * 3 + 2] = -Math.abs(r * s * Math.sin(t)) - 2;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    return g;
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame((state, dt) => {
    const pt = ref.current;
    if (!pt) return;
    const pose = computePose(story);
    const night = Math.max(0, 1 - Math.abs(pose.material - 1)) * (1 - pose.form.clay);
    const hero = 0.3 * (1 - smoothstep(0, 0.15, story.progress.form)) + 0.3 * smoothstep(0.3, 1, story.progress.closing);
    const target = clamp(Math.max(night * 0.95, hero));
    const mat = pt.material as THREE.PointsMaterial;
    mat.opacity = damp(mat.opacity, target, 4, dt);
    pt.visible = mat.opacity > 0.01;
    if (!story.reducedMotion) pt.rotation.y = state.clock.elapsedTime * 0.006;
  });
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial color="#ffffff" size={0.045} sizeAttenuation transparent opacity={0} depthWrite={false} />
    </points>
  );
}

/* ---------------------------------------------------------------- notes particles */

function useSprite() {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!;
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(0.35, "rgba(255,255,255,0.55)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
}

const STAGES = ["opening", "heart", "base"] as const;

function NoteParticles({ follow }: { follow: React.RefObject<THREE.Group | null> }) {
  const sprite = useSprite();
  const group = useRef<THREE.Group>(null);
  const rings = useRef<(THREE.Points<THREE.BufferGeometry> | null)[]>([]);
  const lastVariant = useRef(-1);
  const geos = useMemo(
    () =>
      STAGES.map((_, k) => {
        const n = 150;
        const p = new Float32Array(n * 3);
        const c = new Float32Array(n * 3);
        let seed = 11 + k * 31;
        const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        const R = 1.05 + k * 0.38;
        for (let i = 0; i < n; i++) {
          const a = rnd() * Math.PI * 2;
          const rr = R + (rnd() - 0.5) * 0.28;
          p[i * 3] = Math.cos(a) * rr;
          p[i * 3 + 1] = 1.25 - k * 0.42 + (rnd() - 0.5) * 0.45;
          p[i * 3 + 2] = Math.sin(a) * rr * 0.75;
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(p, 3));
        g.setAttribute("color", new THREE.BufferAttribute(c, 3));
        return g;
      }),
    [],
  );
  useEffect(
    () => () => {
      geos.forEach((g) => g.dispose());
      sprite.dispose();
    },
    [geos, sprite],
  );

  useFrame((state, dt) => {
    const pose = computePose(story);
    const g = group.current;
    if (!g) return;
    g.visible = pose.notes > 0.005;
    if (!g.visible) return;
    const src = follow.current;
    if (src) {
      g.position.copy(src.position);
      g.scale.copy(src.scale);
    }
    // recolour when the open fragrance changes
    const v = story.notesVariant;
    if (v !== lastVariant.current) {
      lastVariant.current = v;
      const f = fragrances[v];
      STAGES.forEach((stage, k) => {
        const notes = f.notes[stage];
        const col = geos[k].getAttribute("color") as THREE.BufferAttribute;
        const tmp = new THREE.Color();
        for (let i = 0; i < col.count; i++) {
          tmp.set(notes[i % notes.length].hue);
          col.setXYZ(i, tmp.r, tmp.g, tmp.b);
        }
        col.needsUpdate = true;
      });
    }
    STAGES.forEach((_, k) => {
      const pts = rings.current[k];
      if (!pts) return;
      const d = pose.notesStage - k;
      const vis = d < -1 ? 0 : d < 0 ? 1 + d : Math.max(0.2, 1 - d * 0.8);
      const mat = pts.material as THREE.PointsMaterial;
      mat.opacity = damp(mat.opacity, vis * pose.notes, 5, dt);
      if (!story.reducedMotion) pts.rotation.y += dt * (0.08 + k * 0.035) * (k % 2 ? -1 : 1);
    });
  });

  return (
    <group ref={group} visible={false}>
      {geos.map((geo, k) => (
        <points
          key={k}
          ref={(el) => {
            rings.current[k] = el as unknown as THREE.Points<THREE.BufferGeometry> | null;
          }}
          geometry={geo}
        >
          <pointsMaterial
            map={sprite}
            vertexColors
            size={0.16 - k * 0.02}
            sizeAttenuation
            transparent
            opacity={0}
            depthWrite={false}
          />
        </points>
      ))}
    </group>
  );
}

/* ---------------------------------------------------------------- soft shadow */

/** A blurred radial shadow under the object: cheaper than a shadow pass and never darkens the backdrop. */
function SoftShadow({ follow }: { follow: React.RefObject<THREE.Group | null> }) {
  const mesh = useRef<THREE.Mesh>(null);
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, "rgba(0,0,0,0.55)");
    grd.addColorStop(0.45, "rgba(0,0,0,0.22)");
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  useEffect(() => () => tex.dispose(), [tex]);
  useFrame(() => {
    const m = mesh.current;
    const src = follow.current;
    if (!m || !src) return;
    m.position.set(src.position.x, src.position.y + 0.005, 0);
    m.scale.setScalar(src.scale.x * 1.9);
    (m.material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - computePose(story).form.clay * 0.4);
  });
  return (
    <mesh ref={mesh} rotation-x={-Math.PI / 2} renderOrder={1}>
      <planeGeometry args={[1, 0.7]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/* ---------------------------------------------------------------- bottle rig */

function Cap({ material }: { material: THREE.Material }) {
  const geo = useMemo(() => createCapGeometry(), []);
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh position={[0, CAP_BASE_Y, 0]} geometry={geo} material={material} />;
}

/* ---------------------------------------------------------------- product photographs */

/** Official product photography (© Kylie Cosmetics), cut out by scripts/cutouts.mjs. One per fragrance, in catalogue order. */
const PHOTO_SRC = fragrances.map((f) => asset(`/products/${f.id}-50.webp`));
/** world height the photograph is drawn at: the full bottle, cap included */
const PHOTO_HEIGHT = TOTAL_HEIGHT * 1.01;

function usePhotos() {
  const [tex, setTex] = useState<THREE.Texture[] | null>(null);
  useEffect(() => {
    let alive = true;
    const loader = new THREE.TextureLoader();
    Promise.all(PHOTO_SRC.map((u) => loader.loadAsync(u)))
      .then((list) => {
        if (!alive) return list.forEach((t) => t.dispose());
        list.forEach((t) => {
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = 4;
        });
        setTex(list);
      })
      .catch(() => {
        /* the 3D form stays on screen */
      });
    return () => {
      alive = false;
    };
  }, []);
  return tex;
}

/** resting lean per fragrance (radians), so the three bottles don't all stand the same way */
const LEAN = [0, -0.13, 0.11];
/** the furthest a variant turn goes before the next photograph takes over (never edge-on) */
const TURN_MAX = 0.62;

/** The 2.0 trio, after the brand's size photograph: three bottles float around the pen spray.
 *  Offsets from the bottle's spot (centre of each object), world height, resting tilt, spin direction, delay. */
const TRIO2 = [
  { x: 0.92, y: 1.42, h: 1.85, tilt: -0.62, dir: 1, delay: 0 },
  { x: -0.95, y: 0.5, h: 1.6, tilt: 0.36, dir: -1, delay: 0.12 },
  { x: 0.5, y: -0.25, h: 1.25, tilt: 0.16, dir: 1, delay: 0.24 },
];
const PEN = { x: -0.08, y: 1.0, h: 1.2, tilt: -0.05 };
/** Intense, notes: how deep the bottle sinks into the paint (share of its height), and where the surface sits */
const DIVE_DEPTH = 0.6;
const POOL_Y = 0.12;

function useTexture(url: string) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let alive = true;
    new THREE.TextureLoader()
      .loadAsync(url)
      .then((t) => {
        if (!alive) return t.dispose();
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        setTex(t);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [url]);
  return tex;
}

/** A glossy pool of red paint and its ripple ring, drawn once on canvases. */
function makePaintTextures() {
  const pool = document.createElement("canvas");
  pool.width = pool.height = 256;
  let g = pool.getContext("2d")!;
  let grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, "rgba(120,6,14,1)");
  grd.addColorStop(0.3, "rgba(168,14,24,1)");
  grd.addColorStop(0.62, "rgba(196,28,36,0.95)");
  grd.addColorStop(1, "rgba(196,28,36,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  // wet highlights: soft arcs on the far side of the pool
  g.strokeStyle = "rgba(255,190,190,0.5)";
  g.lineCap = "round";
  for (const [r, a0, a1, w] of [[70, 3.6, 5.0, 5], [96, 3.9, 4.7, 3], [48, 4.2, 5.3, 2.5]] as const) {
    g.lineWidth = w;
    g.beginPath();
    g.arc(128, 128, r, a0, a1);
    g.stroke();
  }
  const ring = document.createElement("canvas");
  ring.width = ring.height = 256;
  g = ring.getContext("2d")!;
  grd = g.createRadialGradient(128, 128, 84, 128, 128, 128);
  grd.addColorStop(0, "rgba(210,40,46,0)");
  grd.addColorStop(0.45, "rgba(232,70,74,0.95)");
  grd.addColorStop(0.6, "rgba(255,170,170,0.8)");
  grd.addColorStop(1, "rgba(210,40,46,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  const toTex = (c: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return { pool: toTex(pool), ring: toTex(ring) };
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** turns the scanned body so its diagonal groove faces the camera at rest */
const SCAN_ROTATION = 0;

function Rig() {
  const { camera, scene } = useThree();
  const form = useMemo(() => new BottleForm(), []);
  // the procedural body renders at once; the image-to-3D body replaces it when it arrives
  useEffect(() => {
    let alive = true;
    fetch(asset("/models/cosmic-body.bin"))
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
      .then((buf) => {
        if (!alive) return;
        const [vCount, iCount] = new Uint32Array(buf, 0, 2);
        const positions = new Float32Array(buf, 8, vCount * 3);
        const index = new Uint32Array(buf, 8 + vCount * 12, iCount);
        form.adoptMesh(positions, index, SCAN_ROTATION);
      })
      .catch(() => {
        /* keep the procedural body */
      });
    return () => {
      alive = false;
    };
  }, [form]);
  const photos = usePhotos();
  const slab = useMemo(() => makePhotoSolid(), []);
  // the sphere cap, drawn from the same photo, so it can lift off during "the making"
  const capSolid = useMemo(() => {
    const c = makePhotoSolid();
    slab.group.add(c.group);
    return c;
  }, [slab]);
  const trioSlabs = useMemo(() => [makePhotoSolid(), makePhotoSolid()], []);
  // 2.0 trio: three bottles and the pen, each on a pivot at its own centre so it spins in place
  const penTex = useTexture(asset("/products/cosmic-2-0-pen.webp"));
  const trio2 = useMemo(() => {
    const solids = [makePhotoSolid(), makePhotoSolid(), makePhotoSolid(), makePhotoSolid()];
    const pivots = solids.map((s) => {
      const pv = new THREE.Group();
      pv.add(s.group);
      pv.visible = false;
      return pv;
    });
    return { solids, pivots };
  }, []);
  // Intense: the paint the bottle sinks into
  const paint = useMemo(() => makePaintTextures(), []);
  const poolRoot = useRef<THREE.Group>(null);
  const pool = useRef<THREE.Mesh>(null);
  const ripples = useRef<(THREE.Mesh | null)[]>([]);
  const dive = useRef(0);
  useEffect(
    () => () => {
      slab.dispose();
      capSolid.dispose();
      trioSlabs.forEach((s) => s.dispose());
      trio2.solids.forEach((s) => s.dispose());
      paint.pool.dispose();
      paint.ring.dispose();
    },
    [slab, capSolid, trioSlabs, trio2, paint],
  );
  const sculpt = useRef<THREE.Group>(null);
  const group = useRef<THREE.Group>(null);
  const cap = useRef<THREE.Group>(null);
  const bodies = useRef<(THREE.Mesh | null)[]>([]);
  const trio = useRef<(THREE.Group | null)[]>([]);
  const resolved = useMemo(() => createResolved(), []);
  const cur = useRef<ReturnType<typeof computePose> | null>(null);
  const intro = useRef(-1);

  const mats = useMemo(() => {
    const body = new THREE.MeshPhysicalMaterial({
      ior: 1.5,
      // the blush juice is read through thick tinted glass (attenuation), not a separate mesh
      attenuationDistance: 1.5,
      iridescenceIOR: 1.3,
      envMapIntensity: 1,
      side: THREE.FrontSide,
    });
    const cap = new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.05 });
    const flesh = new THREE.MeshPhysicalMaterial({
      color: "#3a2829",
      roughness: 0.82,
      sheen: 1,
      sheenColor: new THREE.Color("#d9a797"),
      sheenRoughness: 0.45,
      transparent: true,
      opacity: 0,
    });
    const trioMats = [1, 2].map((i) => {
      const r = variantResolved(i);
      const b = new THREE.MeshPhysicalMaterial({ clearcoatRoughness: 0.08 });
      applyBody(b, r);
      const c = new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.05 });
      applyCap(c, r);
      return { body: b, cap: c };
    });
    return { body, cap, flesh, trioMats };
  }, []);

  const bodyGeo = useMemo(() => new THREE.SphereGeometry(1, 64, 48), []);

  useEffect(
    () => () => {
      form.dispose();
      bodyGeo.dispose();
      mats.body.dispose();
      mats.cap.dispose();
      mats.flesh.dispose();
      mats.trioMats.forEach((m) => {
        m.body.dispose();
        m.cap.dispose();
      });
    },
    [form, bodyGeo, mats],
  );

  useFrame((state, dt) => {
    const target = computePose(story);
    if (!cur.current) cur.current = structuredClone(target);
    const c = cur.current;
    const calm = story.reducedMotion;
    const L = calm ? 30 : 4.2;
    const dtc = Math.min(dt, 1 / 20);

    for (const k of ["rotY", "tiltZ", "x", "y", "scale", "camX", "camY", "camZ", "lookY", "env", "material", "trio", "notes", "notesStage", "photo", "lift", "grain"] as const) {
      c[k] = damp(c[k], target[k], L, dtc);
    }
    for (const k of ["morph", "press", "clay", "bodies", "capLift"] as const) {
      c.form[k] = damp(c.form[k], target.form[k], calm ? 30 : 7, dtc);
    }

    form.update(c.form.morph, c.form.press);

    const g = group.current;
    if (g) {
      const float = calm ? 0 : Math.sin(state.clock.elapsedTime * 0.7) * 0.025;
      g.position.set(c.x, c.y + float, 0);
      g.rotation.set(0, c.rotY, c.tiltZ);
      g.scale.setScalar(c.scale);
    }

    // the real photograph takes over from the sculpted form; a variant change reads as a card turn
    const photoOn = photos ? c.photo : 0;
    if (sculpt.current) {
      sculpt.current.visible = photoOn < 0.55;
      sculpt.current.scale.setScalar(1 - 0.06 * photoOn);
    }
    if (photos) {
      const a = Math.floor(c.material + 1e-4);
      const frac = c.material - a;
      const next = frac >= 0.5;
      const t = photos[Math.min(photos.length - 1, next ? a + 1 : a)];
      // the bottle swings away to TURN_MAX, the next one swings in from the other side
      const swing = calm ? 0 : next ? -(1 - frac) * 2 * TURN_MAX : frac * 2 * TURN_MAX;
      const atSwap = 1 - Math.abs(frac - 0.5) * 2;
      const dip = calm ? 1 : 1 - 0.4 * smoothstep(0.7, 1, atSwap);
      const lean = THREE.MathUtils.lerp(LEAN[a] ?? 0, LEAN[a + 1] ?? LEAN[a] ?? 0, smoothstep(0, 1, frac));
      const time = state.clock.elapsedTime;
      const idle = calm ? 0 : Math.sin(time * 0.45) * 0.16;
      // the first bottle materialises from grains when the page opens
      if (intro.current < 0) intro.current = time;
      const formed = calm ? 1 : smoothstep(0.4, 3.2, time - intro.current);
      // Cosmic is clear glass: its back surface stays faint so the bottle reads as transparent
      const backOpacity = THREE.MathUtils.lerp(0.3, 1, clamp(c.material));
      // 2.0 in the collection: the bottle gives way to the trio
      const trioK = trioShow(story);
      const opacity = smoothstep(0.25, 1, photoOn) * dip * (1 - smoothstep(0, 0.6, trioK));
      slab.set(t, opacity, PHOTO_HEIGHT, Math.min(formed, c.grain, 1 - trioK * 0.85), backOpacity);
      slab.group.visible = photoOn > 0.01;
      // Intense, notes: the bottle slowly sinks into a pool of red paint
      const diveOn = story.notesVariant === 2 && c.notes > 0.5 ? 1 : 0;
      dive.current = damp(dive.current, diveOn, calm ? 30 : 0.45, dtc);
      const dv = dive.current;
      const sink = easeInOut(clamp(dv)) * DIVE_DEPTH * PHOTO_HEIGHT;
      slab.group.position.y = -sink;
      // the making: the sphere lifts off and tips away while the body re-forms from grains below it
      const lifting = c.lift > 0.002;
      const neck = slab.neck;
      slab.clip(dv > 0.004 ? (POOL_Y + sink) / PHOTO_HEIGHT : -1, lifting ? neck : 2);
      const pm = pool.current;
      if (pm) {
        const grow = smoothstep(0, 0.25, dv);
        pm.visible = dv > 0.004;
        // undo the group's spin so the pool always lies flat towards the camera
        poolRoot.current?.rotation.set(0, -c.rotY, -c.tiltZ, "ZYX");
        pm.scale.set(2.6 * (0.35 + 0.65 * grow), 2.6 * (0.35 + 0.65 * grow), 1);
        (pm.material as THREE.MeshBasicMaterial).opacity = grow;
      }
      ripples.current.forEach((r, i) => {
        if (!r) return;
        const phase = (time * 0.32 + i / 3) % 1;
        const live = smoothstep(0.02, 0.2, dv) * (1 - smoothstep(0.85, 1, dv));
        r.visible = live > 0.01 && !calm;
        r.position.z = 0.002 * (i + 1);
        const sc = 0.9 + phase * 2.4;
        r.scale.set(sc, sc, 1);
        (r.material as THREE.MeshBasicMaterial).opacity = live * Math.sin(phase * Math.PI) * 0.45;
      });
      capSolid.set(t, lifting ? opacity : 0, PHOTO_HEIGHT, formed, backOpacity);
      capSolid.clip(neck, 2);
      // tip about the sphere's own centre, not the bottle's base
      const tip = -c.lift * 0.55;
      const py = ((neck + 1) / 2) * PHOTO_HEIGHT;
      capSolid.group.rotation.set(0, 0, tip);
      capSolid.group.position.set(c.lift * 0.3 + py * Math.sin(tip), c.lift * 0.5 + py * (1 - Math.cos(tip)), c.lift * 0.2);
      // counter the group spin so the label faces the camera, then lean and swing in its own frame
      slab.group.rotation.set(0, -c.rotY + swing + idle, lean - c.tiltZ * 0.5, "YXZ");
    }

    camera.position.set(c.camX, c.camY, c.camZ);
    camera.lookAt(0, c.lookY, 0);

    scene.environmentIntensity = c.env;

    resolveMaterial(resolved, c.material, c.form.clay);
    applyBody(mats.body, resolved);
    if (DEBUG.includes("noiris")) mats.body.iridescence = 0;
    if (DEBUG.includes("opaque")) mats.body.transmission = 0;
    applyCap(mats.cap, resolved);

    if (cap.current) {
      cap.current.position.y = c.form.capLift * 1.6;
      const s = 1 - c.form.capLift;
      cap.current.scale.setScalar(Math.max(0.001, s));
      cap.current.visible = c.form.capLift < 0.97;
    }

    // two anonymous bodies lean in towards the two main hollows
    bodies.current.forEach((mesh, i) => {
      if (!mesh) return;
      const dir = hollowDirection(i);
      const b = c.form.bodies;
      const dist = THREE.MathUtils.lerp(4.2, 1.42, b);
      mesh.position.set(dir.x * dist, 0.72, dir.z * dist);
      mesh.lookAt(0, 0.72, 0);
      mesh.rotateX(-0.22);
      mesh.scale.set(0.82, 1.45, 0.72);
      mesh.visible = b > 0.01 && !photos;
      mats.flesh.opacity = smoothstep(0, 0.35, b);
    });

    trio.current.forEach((t, i) => {
      if (!t) return;
      const side = i === 0 ? -1 : 1;
      const spread = story.mobile ? 1.15 : 1.85;
      t.visible = c.trio > 0.01;
      t.position.set(side * spread * c.trio, c.y + (1 - c.trio) * -2.4, -0.4);
      const sway = story.reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 0.4 + i * 2) * 0.18;
      t.rotation.set(0, photos ? side * -0.35 + sway : c.rotY * 0.6 + side * 0.9, photos ? (LEAN[i + 1] ?? 0) * 1.2 : 0, "YXZ");
      const ts = trioSlabs[i];
      if (photos) ts.set(photos[i + 1], c.trio, PHOTO_HEIGHT);
      ts.group.visible = !!photos;
      t.children.forEach((child) => {
        if (child !== ts.group) child.visible = !photos;
      });
      t.scale.setScalar(c.scale * (0.92 + 0.08 * c.trio));
    });

    // the 2.0 trio: bottles materialise around the pen; a tap spins the bottles, the pen stays still
    const k2 = photos ? trioShow(story) : 0;
    const now = performance.now() / 1000;
    const spread = story.mobile ? 0.7 : 1;
    const size = c.scale * (story.mobile ? 0.98 : 1);
    trio2.pivots.forEach((pv, i) => {
      const solid = trio2.solids[i];
      const isPen = i === 3;
      const L2 = isPen ? PEN : TRIO2[i];
      const tex = isPen ? penTex : photos?.[1];
      pv.visible = k2 > 0.01 && !!tex;
      if (!pv.visible || !tex) return;
      const h = L2.h * size;
      const time = state.clock.elapsedTime;
      const bob = calm || isPen ? 0 : Math.sin(time * 0.8 + i * 1.7) * 0.04;
      pv.position.set(c.x + L2.x * spread * c.scale, c.y + L2.y * spread * c.scale + bob - 0.25 * (1 - k2), 0.1 * i);
      let turn = 0;
      let sway = 0;
      if (!isPen) {
        const d = TRIO2[i];
        if (story.trioSpin > 0) turn = d.dir * Math.PI * 2 * easeInOut(clamp((now - story.trioSpin - d.delay) / (calm ? 0.01 : 1.6)));
        sway = calm ? 0 : Math.sin(time * 0.5 + i * 2.1) * 0.28;
      }
      pv.rotation.set(0, sway, L2.tilt + turn);
      solid.group.position.y = -h / 2;
      solid.set(tex, smoothstep(0, 0.4, k2), h, smoothstep(0.05, 1, k2));
    });
  });

  return (
    <>
      <group ref={group}>
        <group ref={sculpt}>
          <mesh geometry={form.geometry} material={mats.body} />
          <group ref={cap}>
            <Cap material={mats.cap} />
          </group>
        </group>
        <primitive object={slab.group} visible={false} />
        {/* Intense: the paint pool, drawn before the bottle so the bottle stands in it */}
        <group ref={poolRoot} position-y={POOL_Y}>
          <group rotation-x={-1.22}>
            <mesh ref={pool} renderOrder={1} visible={false}>
              <planeGeometry args={[1, 1]} />
              <meshBasicMaterial map={paint.pool} transparent depthWrite={false} toneMapped={false} opacity={0} />
            </mesh>
            {[0, 1, 2].map((i) => (
              <mesh
                key={i}
                ref={(el) => {
                  ripples.current[i] = el;
                }}
                renderOrder={1}
                visible={false}
              >
                <planeGeometry args={[1, 1]} />
                <meshBasicMaterial map={paint.ring} transparent depthWrite={false} toneMapped={false} opacity={0} />
              </mesh>
            ))}
          </group>
        </group>
        {[0, 1].map((i) => (
          <mesh
            key={i}
            ref={(el) => {
              bodies.current[i] = el;
            }}
            geometry={bodyGeo}
            material={mats.flesh}
            visible={false}
          />
        ))}
      </group>
      {mats.trioMats.map((m, i) => (
        <group
          key={i}
          ref={(el) => {
            trio.current[i] = el;
          }}
          visible={false}
        >
          <mesh geometry={form.geometry} material={m.body} />
          <Cap material={m.cap} />
          <primitive object={trioSlabs[i].group} />
        </group>
      ))}
      {trio2.pivots.map((pv, i) => (
        <primitive key={`trio2-${i}`} object={pv} />
      ))}
      <Ingredients follow={group} />
      <Warmup />
      <NoteParticles follow={group} />
      <SoftShadow follow={group} />
    </>
  );
}

/* ---------------------------------------------------------------- readiness */

function Ready() {
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    done.current = true;
    requestAnimationFrame(() => document.documentElement.classList.add("gl-ready"));
  });
  return null;
}

export default function SceneCanvas() {
  const [dpr, setDpr] = useState(1.5);
  const [lowPower, setLowPower] = useState(false);
  return (
    <Canvas
      className="stage-canvas"
      dpr={dpr}
      camera={{ fov: 30, near: 0.1, far: 60, position: [0, 0.95, 6.4] }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      aria-hidden
    >
      <PerformanceMonitor
        onDecline={() => {
          setDpr(1);
          setLowPower(true);
        }}
        onIncline={() => setDpr(Math.min(1.75, window.devicePixelRatio || 1))}
      />
      <Backdrop />
      <Studio lowPower={lowPower} />
      <Stars />
      <Rig />
      <Ready />
    </Canvas>
  );
}
