"use client";

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import * as THREE from "three";

/*
 * The first time a scene's objects appear, the GPU has to compile their shaders and upload their
 * textures, which cost one long frame (measured: ~180 ms entering the collection). This renders the
 * whole scene once, every object forced visible, into a tiny off-screen target while the page is
 * idle, so that cost is paid before anyone scrolls there. Nothing is drawn to the screen.
 */
const DELAYS = [1800, 5000];

export function Warmup({ delays = DELAYS }: { delays?: number[] }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    const target = new THREE.WebGLRenderTarget(64, 64);
    const run = () => {
      const hidden: THREE.Object3D[] = [];
      scene.traverse((o) => {
        if (!o.visible) {
          hidden.push(o);
          o.visible = true;
        }
      });
      // screen variants (tone mapped, sRGB output)…
      gl.compile(scene, camera);
      // …and the off-screen variants used by the transmission pass, plus texture uploads
      const prev = gl.getRenderTarget();
      gl.setRenderTarget(target);
      gl.render(scene, camera);
      gl.setRenderTarget(prev);
      hidden.forEach((o) => (o.visible = false));
    };
    const idle = (cb: () => void) =>
      typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(cb, { timeout: 1000 }) : window.setTimeout(cb, 0);
    const timers = delays.map((ms) => window.setTimeout(() => idle(run), ms));
    return () => {
      timers.forEach(clearTimeout);
      target.dispose();
    };
  }, [gl, scene, camera, delays]);
  return null;
}
