import type * as THREE from "three";

/*
 * Uploads textures to the GPU one at a time, each in its own idle slot, as soon as they have loaded.
 * Left to the first render that needs them, a dozen large photographs upload together in one long
 * frame (measured: ~1.3 s with a cold cache), which is exactly when someone starts scrolling or tabbing.
 */
const queue: { gl: THREE.WebGLRenderer; tex: THREE.Texture }[] = [];
let busy = false;

const idle = (fn: () => void) =>
  typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(fn, { timeout: 2000 }) : window.setTimeout(fn, 50);

function pump() {
  const next = queue.shift();
  if (!next) {
    busy = false;
    return;
  }
  busy = true;
  idle(() => {
    try {
      next.gl.initTexture(next.tex);
    } catch {
      /* a texture disposed meanwhile is simply skipped */
    }
    pump();
  });
}

export function uploadWhenIdle(gl: THREE.WebGLRenderer, tex: THREE.Texture | THREE.Texture[]) {
  for (const t of Array.isArray(tex) ? tex : [tex]) queue.push({ gl, tex: t });
  if (!busy) pump();
}
