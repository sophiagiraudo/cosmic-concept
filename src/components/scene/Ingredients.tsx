"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { story } from "@/lib/story";
import { clamp, smoothstep } from "@/lib/timeline";

/*
 * Each fragrance's "world": its listed notes as small sculpted objects floating around the bottle
 * (a still-life in motion, in the spirit of the brand's ingredient photography). All geometry and
 * materials are procedural; nothing here is taken from an official asset.
 */

type Kind = "petal" | "jasmine" | "citrus" | "vanilla" | "amber" | "wood" | "pear" | "pepper" | "lavender" | "drop" | "benzoin";

/** per fragrance, in catalogue order: which objects and how many */
const WORLDS: [Kind, number][][] = [
  // cosmic — star jasmine, blood orange, golden amber, red peony, vanilla musk, cedarwood
  [["petal", 6], ["jasmine", 3], ["citrus", 2], ["amber", 3], ["vanilla", 2], ["wood", 3]],
  // cosmic 2.0 — pear, pink pepper, vanilla orchid, lavender, amber, sandalwood
  [["pear", 2], ["pepper", 7], ["jasmine", 3], ["lavender", 3], ["amber", 2], ["wood", 2]],
  // cosmic intense — red lacquer drops, blood orange, golden amber, benzoin, vanilla musk
  [["drop", 7], ["citrus", 2], ["amber", 3], ["benzoin", 2], ["vanilla", 2]],
];

/** deterministic pseudo-random */
function rand(seed: number) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function citrusTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f3d9b4";
  g.beginPath();
  g.arc(128, 128, 126, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#c2412c";
  g.beginPath();
  g.arc(128, 128, 116, 0, Math.PI * 2);
  g.fill();
  for (let i = 0; i < 11; i++) {
    const a0 = (i / 11) * Math.PI * 2 + 0.05;
    const a1 = ((i + 1) / 11) * Math.PI * 2 - 0.05;
    const grad = g.createRadialGradient(128, 128, 10, 128, 128, 108);
    grad.addColorStop(0, "#f08a4b");
    grad.addColorStop(1, "#b3201c");
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(128 + Math.cos((a0 + a1) / 2) * 12, 128 + Math.sin((a0 + a1) / 2) * 12);
    g.arc(128, 128, 106, a0, a1);
    g.closePath();
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function pearGeometry() {
  const pts = [
    [0, 0], [0.16, 0.02], [0.26, 0.12], [0.28, 0.26], [0.22, 0.4], [0.14, 0.52], [0.12, 0.62], [0.08, 0.7], [0, 0.72],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(new THREE.SplineCurve(pts).getSpacedPoints(24), 32);
  g.translate(0, -0.36, 0);
  return g;
}

interface Item {
  kind: Kind;
  world: number;
  mesh: THREE.Object3D;
  base: THREE.Vector3;
  spin: THREE.Vector3;
  size: number;
  phase: number;
}

export function Ingredients({ follow }: { follow: React.RefObject<THREE.Group | null> }) {
  const root = useRef<THREE.Group>(null);

  const kit = useMemo(() => {
    const citrusMap = citrusTexture();
    const geo = {
      petal: new THREE.SphereGeometry(1, 20, 12).scale(0.32, 0.04, 0.22),
      jasmine: new THREE.SphereGeometry(1, 16, 10).scale(0.13, 0.02, 0.06),
      citrus: new THREE.CylinderGeometry(0.34, 0.34, 0.05, 40),
      vanilla: new THREE.CapsuleGeometry(0.035, 1.05, 6, 12),
      amber: new THREE.IcosahedronGeometry(0.16, 0),
      wood: new THREE.BoxGeometry(0.06, 0.9, 0.05),
      pear: pearGeometry(),
      pepper: new THREE.SphereGeometry(0.05, 14, 10),
      lavender: new THREE.CapsuleGeometry(0.03, 0.06, 4, 8),
      drop: new THREE.SphereGeometry(0.2, 28, 20),
      benzoin: new THREE.DodecahedronGeometry(0.12, 0),
    } satisfies Record<Kind, THREE.BufferGeometry>;
    const mat = {
      petal: new THREE.MeshPhysicalMaterial({ color: "#d63a4f", roughness: 0.55, sheen: 1, sheenColor: new THREE.Color("#ff9aa8"), side: THREE.DoubleSide }),
      jasmine: new THREE.MeshPhysicalMaterial({ color: "#fbf6ee", roughness: 0.5, sheen: 0.6, side: THREE.DoubleSide }),
      citrus: [
        new THREE.MeshStandardMaterial({ color: "#d4592c", roughness: 0.6 }),
        new THREE.MeshStandardMaterial({ map: citrusMap, roughness: 0.45 }),
        new THREE.MeshStandardMaterial({ map: citrusMap, roughness: 0.45 }),
      ],
      vanilla: new THREE.MeshStandardMaterial({ color: "#2a1a12", roughness: 0.45, metalness: 0.1 }),
      amber: new THREE.MeshPhysicalMaterial({ color: "#e0901f", roughness: 0.12, transmission: 0.6, thickness: 0.3, ior: 1.54, flatShading: true }),
      wood: new THREE.MeshStandardMaterial({ color: "#9c6b45", roughness: 0.85 }),
      pear: new THREE.MeshPhysicalMaterial({ color: "#c9cf6a", roughness: 0.42, clearcoat: 0.4 }),
      pepper: new THREE.MeshPhysicalMaterial({ color: "#e2788f", roughness: 0.35, clearcoat: 0.6 }),
      lavender: new THREE.MeshStandardMaterial({ color: "#8a7ad6", roughness: 0.6 }),
      drop: new THREE.MeshPhysicalMaterial({ color: "#c4121c", roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03 }),
      benzoin: new THREE.MeshPhysicalMaterial({ color: "#a8561a", roughness: 0.2, transmission: 0.35, thickness: 0.2, flatShading: true }),
    };
    return { geo, mat, citrusMap };
  }, []);

  const items = useMemo(() => {
    const list: Item[] = [];
    let seed = 1;
    WORLDS.forEach((world, w) => {
      const total = world.reduce((n, [, c]) => n + c, 0);
      let slot = 0;
      for (const [kind, count] of world) {
        for (let i = 0; i < count; i++, slot++, seed++) {
          const isLavender = kind === "lavender";
          const mesh = isLavender ? new THREE.Group() : new THREE.Mesh(kit.geo[kind], kit.mat[kind]);
          if (isLavender) {
            // a sprig: stem + buds
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.9, 6), kit.mat.wood);
            mesh.add(stem);
            for (let b = 0; b < 9; b++) {
              const bud = new THREE.Mesh(kit.geo.lavender, kit.mat.lavender);
              bud.position.set(Math.sin(b * 2.4) * 0.03, 0.12 + b * 0.04, Math.cos(b * 2.4) * 0.03);
              mesh.add(bud);
            }
          }
          // a loose ring around the bottle, leaving the front-centre clear
          const a = (slot / total) * Math.PI * 2 + rand(seed) * 0.5;
          const radius = 1.3 + rand(seed + 7) * 0.9;
          const base = new THREE.Vector3(Math.cos(a) * radius, 0.15 + rand(seed + 3) * 2.1, Math.sin(a) * radius * 0.7 - 0.35);
          // keep the bottle and the copy column (to the left) clear
          if (Math.abs(base.x) < 1.0) base.x = Math.sign(base.x || 1) * (1.0 + rand(seed + 9) * 0.5);
          if (base.x < -1.6) base.x = -1.6 + rand(seed + 21) * 0.3;
          const size = kind === "drop" ? 0.35 + rand(seed + 5) * 0.55 : 0.45 + rand(seed + 5) * 0.3;
          list.push({
            kind,
            world: w,
            mesh,
            base,
            size,
            phase: rand(seed + 11) * Math.PI * 2,
            spin: new THREE.Vector3(rand(seed + 1) - 0.5, rand(seed + 2) - 0.5, rand(seed + 4) - 0.5).multiplyScalar(0.6),
          });
          mesh.rotation.set(rand(seed + 13) * 6, rand(seed + 17) * 6, rand(seed + 19) * 6);
          mesh.visible = false;
        }
      }
    });
    return list;
  }, [kit]);

  const shown = useRef(new Float32Array(items.length));

  useEffect(() => {
    const g = root.current;
    if (!g) return;
    items.forEach((it) => g.add(it.mesh));
    return () => {
      items.forEach((it) => g.remove(it.mesh));
    };
  }, [items]);

  useEffect(
    () => () => {
      Object.values(kit.geo).forEach((g) => g.dispose());
      Object.values(kit.mat).forEach((m) => (Array.isArray(m) ? m.forEach((x) => x.dispose()) : m.dispose()));
      kit.citrusMap.dispose();
    },
    [kit],
  );


  useFrame((state, dt) => {
    const g = root.current;
    const f = follow.current;
    if (!g || !f) return;
    g.position.copy(f.position);
    g.scale.copy(f.scale);

    const p = story.progress;
    const inWorld = smoothstep(0.02, 0.1, p.collection) * (1 - smoothstep(0.05, 0.3, p.closing));
    // which fragrance's world: the collection selection, then the notes tab
    const value = p.notes > 0.02 ? story.notesVariant : story.variant;
    const t = state.clock.elapsedTime;
    const calm = story.reducedMotion;
    const k = 1 - Math.exp(-6 * Math.min(dt, 1 / 20));

    items.forEach((it, i) => {
      const target = inWorld * clamp(1 - Math.abs(value - it.world) * 1.6, 0, 1);
      shown.current[i] += (target - shown.current[i]) * k;
      const s = shown.current[i];
      it.mesh.visible = s > 0.01;
      if (!it.mesh.visible) return;
      const bob = calm ? 0 : Math.sin(t * 0.6 + it.phase) * 0.08;
      // objects drift in from further out as they appear
      const out = 1 + (1 - s) * 0.6;
      it.mesh.position.set(it.base.x * out, it.base.y + bob - (1 - s) * 0.4, it.base.z * out);
      it.mesh.scale.setScalar(it.size * smoothstep(0, 1, s));
      if (!calm) {
        it.mesh.rotation.x += it.spin.x * dt;
        it.mesh.rotation.y += it.spin.y * dt;
        it.mesh.rotation.z += it.spin.z * dt;
      }
    });
  });

  return <group ref={root} />;
}
