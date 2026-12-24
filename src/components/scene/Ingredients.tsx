"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { asset } from "@/lib/asset";
import { story } from "@/lib/story";
import { trioShow } from "@/lib/pose";
import { clamp, smoothstep } from "@/lib/timeline";
import { makePhotoSolid } from "./photoSolid";

/*
 * Each fragrance's "world": its listed notes floating around the bottle, made from the brand's own
 * ingredient photography (© Kylie Cosmetics, from the product pages), cut out by scripts/ingredients.mjs
 * and given volume with the same smooth photo solid as the bottle. They materialise from grains.
 */

const NAMES = [
  "star-jasmine",
  "blood-orange",
  "golden-amber",
  "vanilla",
  "sandalwood",
  "pear",
  "pink-pepper",
  "vanilla-orchid",
  "lavender",
  "amber",
  "benzoin",
] as const;
type Name = (typeof NAMES)[number];

/** per fragrance, in catalogue order: [ingredient, count, world height] */
const WORLDS: [Name, number, number][][] = [
  // cosmic — star jasmine, blood orange, golden amber, vanilla musk, cedarwood (sandalwood photo as wood)
  [["star-jasmine", 2, 0.55], ["blood-orange", 2, 0.6], ["golden-amber", 2, 0.6], ["vanilla", 1, 0.9], ["sandalwood", 1, 0.75]],
  // cosmic 2.0 — pear, pink pepper, vanilla orchid, lavender, amber, sandalwood
  [["pear", 2, 0.42], ["pink-pepper", 1, 0.6], ["vanilla-orchid", 2, 0.75], ["lavender", 2, 0.8], ["amber", 1, 0.6], ["sandalwood", 1, 0.7]],
  // cosmic intense — star jasmine, blood orange, golden amber, benzoin, vanilla musk
  [["blood-orange", 2, 0.62], ["golden-amber", 2, 0.62], ["benzoin", 2, 0.55], ["vanilla", 1, 0.9], ["star-jasmine", 2, 0.5]],
];

/** deterministic pseudo-random */
function rand(seed: number) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function useIngredientTextures() {
  const [tex, setTex] = useState<Record<Name, THREE.Texture> | null>(null);
  useEffect(() => {
    let alive = true;
    const loader = new THREE.TextureLoader();
    Promise.all(NAMES.map((n) => loader.loadAsync(asset(`/ingredients/${n}.webp`))))
      .then((list) => {
        if (!alive) return list.forEach((t) => t.dispose());
        list.forEach((t) => {
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = 4;
        });
        setTex(Object.fromEntries(NAMES.map((n, i) => [n, list[i]])) as Record<Name, THREE.Texture>);
      })
      .catch(() => {
        /* the bottle stays on its own */
      });
    return () => {
      alive = false;
    };
  }, []);
  return tex;
}

interface Item {
  name: Name;
  world: number;
  solid: ReturnType<typeof makePhotoSolid>;
  base: THREE.Vector3;
  height: number;
  phase: number;
  lean: number;
  turn: number;
}

export function Ingredients({ follow }: { follow: React.RefObject<THREE.Group | null> }) {
  const root = useRef<THREE.Group>(null);
  const textures = useIngredientTextures();

  const items = useMemo(() => {
    const list: Item[] = [];
    let seed = 1;
    WORLDS.forEach((world, w) => {
      const total = world.reduce((n, [, c]) => n + c, 0);
      let slot = 0;
      for (const [name, count, height] of world) {
        for (let i = 0; i < count; i++, slot++, seed++) {
          // a loose ring around the bottle, leaving the bottle and the copy column (left) clear
          const a = (slot / total) * Math.PI * 2 + rand(seed) * 0.5;
          const radius = 1.35 + rand(seed + 7) * 0.8;
          const base = new THREE.Vector3(Math.cos(a) * radius, 0.1 + rand(seed + 3) * 2.0, Math.sin(a) * radius * 0.5 - 0.2);
          if (Math.abs(base.x) < 1.05) base.x = Math.sign(base.x || 1) * (1.05 + rand(seed + 9) * 0.5);
          if (base.x < -1.6) base.x = -1.6 + rand(seed + 21) * 0.3;
          const solid = makePhotoSolid();
          solid.group.visible = false;
          list.push({
            name,
            world: w,
            solid,
            base,
            height: height * (0.85 + rand(seed + 5) * 0.3),
            phase: rand(seed + 11) * Math.PI * 2,
            lean: (rand(seed + 13) - 0.5) * 0.9,
            turn: (rand(seed + 17) - 0.5) * 0.8,
          });
        }
      }
    });
    return list;
  }, []);

  const shown = useRef(new Float32Array(items.length));

  useEffect(() => {
    const g = root.current;
    if (!g) return;
    items.forEach((it) => g.add(it.solid.group));
    return () => {
      items.forEach((it) => {
        g.remove(it.solid.group);
        it.solid.dispose();
      });
    };
  }, [items]);

  useFrame((state, dt) => {
    const g = root.current;
    const f = follow.current;
    if (!g || !f || !textures) return;
    g.position.copy(f.position);
    g.scale.copy(f.scale);

    const p = story.progress;
    // 2.0's trio takes the stage in the collection: its ingredients wait for the notes
    const inWorld = smoothstep(0.02, 0.1, p.collection) * (1 - smoothstep(0.05, 0.3, p.closing)) * (1 - trioShow(story));
    // which fragrance's world: the collection selection, then the notes tab
    const value = p.notes > 0.02 ? story.notesVariant : story.variant;
    const t = state.clock.elapsedTime;
    const calm = story.reducedMotion;
    const k = 1 - Math.exp(-4 * Math.min(dt, 1 / 20));

    items.forEach((it, i) => {
      const target = inWorld * clamp(1 - Math.abs(value - it.world) * 1.6, 0, 1);
      shown.current[i] += (target - shown.current[i]) * k;
      const s = shown.current[i];
      const visible = s > 0.01;
      it.solid.group.visible = visible;
      if (!visible) return;
      const bob = calm ? 0 : Math.sin(t * 0.55 + it.phase) * 0.07;
      const sway = calm ? 0 : Math.sin(t * 0.35 + it.phase * 1.7) * 0.3;
      // drift in from slightly further out while the grains gather
      const out = 1 + (1 - s) * 0.35;
      it.solid.group.position.set(it.base.x * out, it.base.y + bob, it.base.z);
      it.solid.group.rotation.set(0, it.turn + sway, it.lean + (calm ? 0 : Math.sin(t * 0.3 + it.phase) * 0.08), "YXZ");
      it.solid.set(textures[it.name], smoothstep(0, 0.4, s), it.height, calm ? 1 : smoothstep(0.05, 0.95, s));
    });
  });

  return <group ref={root} />;
}
