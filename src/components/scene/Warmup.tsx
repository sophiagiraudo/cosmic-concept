"use client";

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import * as THREE from "three";

/*
 * The first time a scene's objects appear, the GPU has to compile their shaders and upload their
 * textures, which cost one long frame (measured: ~180 ms entering the collection). This pays that
 * cost while the page is idle, before anyone scrolls there: shaders compile in parallel where the GPU
 * supports it (compileAsync), then one off-screen render covers the transmission pass and the texture
 * uploads. The first pass starts right after the scene mounts, while the page is still loading, rather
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
    /** runs `fn` with every object in the scene forced visible */
    const allVisible = <T,>(fn: () => T): T => {
      const hidden: THREE.Object3D[] = [];
      scene.traverse((o) => {
        if (!o.visible) {
          hidden.push(o);
          o.visible = true;
        }
      });
      try {
        return fn();
      } finally {
        hidden.forEach((o) => (o.visible = false));
      }
    };
    const run = async () => {
      // screen variants (tone mapped, sRGB output), compiled in parallel where the GPU supports it
      await allVisible(() => gl.compileAsync(scene, camera)).catch(() => {});
      if (!alive) return;
      // the off-screen variants used by the transmission pass, plus texture uploads
      await idle();
      if (!alive) return;
      allVisible(() => {
        const prev = gl.getRenderTarget();
        gl.setRenderTarget(target);
        gl.render(scene, camera);
        gl.setRenderTarget(prev);
      });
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
