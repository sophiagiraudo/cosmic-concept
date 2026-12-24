"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { fragrances } from "@/data/fragrances";
import { publish, SCENES, story, type SceneId } from "@/lib/story";
import { mediaCover, paletteAt } from "@/lib/pose";
import { activeIndex, collectionValue, hexToRgb, notesStage, sectionProgress, windowed } from "@/lib/timeline";

const SceneCanvas = dynamic(() => import("./scene/SceneCanvas"), { ssr: false });

function webglAvailable() {
  try {
    if (new URLSearchParams(location.search).has("nowebgl")) return false;
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") || c.getContext("webgl");
    return !!gl;
  } catch {
    return false;
  }
}

interface FadeTarget {
  el: HTMLElement;
  win: [number, number, number, number];
  scene?: SceneId;
  step?: HTMLElement;
}

/**
 * Reads native scroll once per animation frame and writes the shared story state.
 * It never prevents, smooths or redirects scrolling.
 */
export default function ScrollDirector() {
  const [gl, setGl] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const ok = webglAvailable();
    root.classList.add(ok ? "has-webgl" : "no-webgl");
    let idle = 0;
    if (ok) {
      // let the poster paint first, then bring the live scene in
      const ric = window.requestIdleCallback ?? ((cb: () => void, _o?: IdleRequestOptions) => window.setTimeout(cb, 200));
      idle = ric(() => setGl(true), { timeout: 1500 }) as unknown as number;
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const narrow = window.matchMedia("(max-width: 760px)");
    const syncMedia = () => {
      story.reducedMotion = reduced.matches;
      story.mobile = narrow.matches;
      root.classList.toggle("reduced-motion", reduced.matches);
    };
    syncMedia();
    reduced.addEventListener("change", syncMedia);
    narrow.addEventListener("change", syncMedia);

    const sections = SCENES.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const steps = Array.from(document.querySelectorAll<HTMLElement>("[data-step]"));
    const fades: FadeTarget[] = Array.from(document.querySelectorAll<HTMLElement>("[data-fade]")).map((el) => {
      const win = el.dataset.fade!.split(",").map(Number) as FadeTarget["win"];
      const step = el.closest<HTMLElement>("[data-step]") ?? undefined;
      const scene = (el.closest<HTMLElement>("[data-scene]")?.id as SceneId | undefined) ?? undefined;
      return { el, win, step, scene };
    });

    const photo = document.querySelector<HTMLElement>(".backdrop__photo");
    const videos = Array.from(document.querySelectorAll<HTMLVideoElement | HTMLImageElement>(".backdrop__video"));
    const lastVideo = videos.map(() => "");
    // a film with data-start skips its opening (the 2.0 film opens on the same portrait as the hero) and loops from there
    for (const v of videos) {
      if (!(v instanceof HTMLVideoElement) || !v.dataset.start) continue;
      const start = Number(v.dataset.start);
      v.addEventListener("loadedmetadata", () => {
        if (v.currentTime < start) v.currentTime = start;
      });
      v.addEventListener("ended", () => {
        v.currentTime = start;
        v.play().catch(() => {});
      });
    }
    // the opening film waits for the page to load, so its poster is what paints first
    const film = document.querySelector<HTMLVideoElement>(".backdrop__film");
    let loaded = document.readyState === "complete";
    const onLoad = () => (loaded = true);
    window.addEventListener("load", onLoad, { once: true });
    let lastPhoto = "";

    const colour = { cur: null as null | Record<string, number[]>, last: "" };
    let raf = 0;
    let lastT = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - lastT) / 1000);
      lastT = now;
      const vh = window.innerHeight;
      const centre = vh * 0.5;
      let current: SceneId = story.current;

      for (const sec of sections) {
        const r = sec.getBoundingClientRect();
        const id = sec.id as SceneId;
        story.progress[id] = sectionProgress(r.top, r.height, vh);
        if (r.top <= centre && r.bottom > centre) current = id;
        if (id === "collection") {
          const count = fragrances.length;
          const stepH = r.height / count;
          story.variant = collectionValue(-r.top / stepH, count);
        }
      }
      story.current = current;
      story.notesStage = notesStage(story.progress.notes);
      if (current === "collection" || story.progress.collection < 1) {
        // the notes open on the fragrance last seen in the collection
        story.notesVariant = activeIndex(story.variant, fragrances.length);
      }

      // per-step positions (fragrance articles)
      const stepPos = new Map<HTMLElement, number>();
      for (const s of steps) {
        const r = s.getBoundingClientRect();
        stepPos.set(s, -r.top / r.height);
      }

      for (const f of fades) {
        const x = f.step ? stepPos.get(f.step)! : f.scene ? story.progress[f.scene] : 0;
        const v = windowed(x, ...f.win);
        const o = v.toFixed(3);
        if (f.el.style.opacity !== o) {
          f.el.style.opacity = o;
          f.el.style.transform = story.reducedMotion ? "" : `translate3d(0, ${((1 - v) * 18).toFixed(1)}px, 0)`;
          f.el.classList.toggle("is-faded", v < 0.02);
        }
      }

      // campaign media: the portrait gives way as the bottle forms; the splash film plays behind 2.0
      const p = story.progress;
      const media = mediaCover(story);
      const photoO = media.photo.toFixed(3);
      if (photo && photoO !== lastPhoto) {
        lastPhoto = photoO;
        photo.style.opacity = photoO;
        photo.style.visibility = photoO === "0.000" ? "hidden" : "";
      }
      if (film) {
        const play = loaded && media.photo > 0.02 && !story.reducedMotion;
        if (play && film.paused) {
          film.preload = "auto";
          film.play().catch(() => {});
        } else if (!play && !film.paused) film.pause();
      }
      videos.forEach((video, i) => {
        const v = media.videos[i] ?? 0;
        const vo = v.toFixed(3);
        if (vo !== lastVideo[i]) {
          lastVideo[i] = vo;
          video.style.opacity = vo;
          // a layer at zero is taken out of compositing (a full-screen mask or filter still costs a frame)
          video.style.visibility = vo === "0.000" ? "hidden" : "";
        }
        if (!(video instanceof HTMLVideoElement)) {
          if (p.object > 0.4 && video.dataset.src && !video.src) video.src = video.dataset.src;
          return;
        }
        if (p.object > 0.4 && video.preload === "none") video.preload = "auto";
        const shouldPlay = v > 0.02 && !story.reducedMotion;
        if (shouldPlay && video.paused) video.play().catch(() => {});
        else if (!shouldPlay && !video.paused) video.pause();
      });

      // backdrop colours (also used by the DOM fallback)
      const pal = paletteAt(story);
      const k = story.reducedMotion ? 1 : 1 - Math.exp(-dt * 5);
      const keys = ["bgA", "bgB", "glow", "ink", "muted", "accent"] as const;
      if (!colour.cur) colour.cur = Object.fromEntries(keys.map((key) => [key, hexToRgb(pal[key])]));
      let css = "";
      for (const key of keys) {
        const t = hexToRgb(pal[key]);
        const c = colour.cur[key];
        for (let i = 0; i < 3; i++) c[i] += (t[i] - c[i]) * k;
        css += `--${key}:rgb(${c.map((v) => Math.round(v)).join(",")});`;
      }
      if (css !== colour.last) {
        colour.last = css;
        root.style.cssText = css;
      }

      publish({
        current,
        activeVariant: activeIndex(story.variant, fragrances.length),
        notesVariant: story.notesVariant,
        notesStage: Math.round(story.notesStage),
      });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("load", onLoad);
      if (idle) (window.cancelIdleCallback ?? window.clearTimeout)(idle);
      reduced.removeEventListener("change", syncMedia);
      narrow.removeEventListener("change", syncMedia);
    };
  }, []);

  return gl ? <SceneCanvas /> : null;
}
