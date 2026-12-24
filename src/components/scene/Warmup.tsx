"use client";

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import * as THREE from "three";

/*
 * The first time a scene's objects appear, the GPU has to compile their shaders and upload their
 * textures, which cost one long frame (measured: ~180 ms entering the collection). This pays that
 * cost while the page is idle, before anyone scrolls there, a few objects at a time and each step in its
 * own idle slot (one long compile of everything at once held a software-rendered page for over a second):
 * their shaders compile, then a small off-screen render covers the transmission pass. Textures upload
 * one by one as they load (upload.ts). The first pass starts right after the scene mounts, while the page is still loading, rather
 * than later, when someone may already be reading or tapping. Nothing is drawn to the screen.
 */
const DELAYS = [300, 5000];

export function Warmup({ delays = DELAYS }: { delays?: number[] }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    const target = new THREE.WebGLRenderTarget(64, 64);
    let alive = true;
    const idle = () =>
      new Promise<void>((done) =>
        typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(() => done(), { timeout: 1000 }) : window.setTimeout(done, 0),
      );
    /** renders only `part` (forced visible, everything else hidden) into the small off-screen target */
    const renderPart = (part: THREE.Object3D) => {
      const saved: [THREE.Object3D, boolean][] = [];
      scene.traverse((o) => saved.push([o, o.visible]));
      scene.traverse((o) => (o.visible = false));
      scene.visible = true;
      for (let a: THREE.Object3D | null = part; a; a = a.parent) a.visible = true;
      part.traverse((o) => (o.visible = true));
      try {
        const prev = gl.getRenderTarget();
        gl.setRenderTarget(target);
        gl.render(scene, camera);
        gl.setRenderTarget(prev);
      } finally {
        saved.forEach(([o, v]) => (o.visible = v));
      }
    };
    /** the scene's drawable pieces, a few objects each, so no single warm-up frame is long */
    const parts = () => {
      const out: THREE.Object3D[] = [];
      const walk = (o: THREE.Object3D) => {
        let meshes = 0;
        o.traverse((c) => (meshes += (c as THREE.Mesh).isMesh ? 1 : 0));
        if (meshes <= 3 || o.children.length === 0) {
          if (meshes) out.push(o);
          return;
        }
        o.children.forEach(walk);
      };
      walk(scene);
      return out;
    };
    /** compiles the screen variants of `part`'s materials only (with the scene's lights) */
    const compilePart = (part: THREE.Object3D) => {
      const hidden: THREE.Object3D[] = [];
      part.traverse((o) => {
        if (!o.visible) {
          hidden.push(o);
          o.visible = true;
        }
      });
      try {
        gl.compile(part, camera, scene);
      } finally {
        hidden.forEach((o) => (o.visible = false));
      }
    };
    const run = async () => {
      // piece by piece, each in its own idle slot: first the screen variants of the shaders, then one
      // small off-screen render for the variants used by the transmission pass
      for (const part of parts()) {
        await idle();
        if (!alive) return;
        compilePart(part);
        await idle();
        if (!alive) return;
        renderPart(part);
      }
    };
    const timers = delays.map((ms) => window.setTimeout(() => idle().then(run), ms));
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
      target.dispose();
    };
  }, [gl, scene, camera, delays]);
  return null;
}
