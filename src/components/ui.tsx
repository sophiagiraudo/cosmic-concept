"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore, type KeyboardEvent } from "react";
import { fragrances } from "@/data/fragrances";
import { getServerSnapshot, getSnapshot, SCENE_LABELS, SCENES, story, subscribe } from "@/lib/story";
import { variantScrollTarget } from "@/lib/timeline";
import { asset } from "@/lib/asset";

const useUi = () => useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

/* ------------------------------------------------------------ chapter */

export function Chapter() {
  const { current } = useUi();
  const i = SCENES.indexOf(current);
  return (
    <p className="chapter" aria-live="off">
      <span className="chapter__num">{String(i + 1).padStart(2, "0")}</span>
      <span className="chapter__sep" aria-hidden>
        /
      </span>
      <span className="chapter__total">{String(SCENES.length).padStart(2, "0")}</span>
      <span className="chapter__label">{SCENE_LABELS[current]}</span>
    </p>
  );
}

/* ------------------------------------------------------------ swatch */

export function Swatch({ id }: { id: string }) {
  return <span className={`swatch swatch--${id}`} style={{ backgroundImage: `url("${asset(`/swatches/${id}.png`)}")` }} aria-hidden />;
}

/* ------------------------------------------------------------ variant selector */

function scrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

export function goToVariant(index: number) {
  const section = document.getElementById("collection");
  if (!section) return;
  const top = section.getBoundingClientRect().top + window.scrollY;
  const stepH = section.offsetHeight / fragrances.length;
  window.scrollTo({ top: variantScrollTarget(index, fragrances.length, top, stepH), behavior: scrollBehavior() });
  history.replaceState(null, "", `#${fragrances[index].id}`);
}

function rovingKeys(e: KeyboardEvent<HTMLElement>, count: number, current: number, select: (i: number) => void) {
  const map: Record<string, number> = {
    ArrowRight: 1,
    ArrowDown: 1,
    ArrowLeft: -1,
    ArrowUp: -1,
  };
  let next = -1;
  if (e.key in map) next = (current + map[e.key] + count) % count;
  if (e.key === "Home") next = 0;
  if (e.key === "End") next = count - 1;
  if (next < 0) return;
  e.preventDefault();
  select(next);
  const buttons = e.currentTarget.querySelectorAll<HTMLElement>("[data-index]");
  buttons[next]?.focus();
}

export function VariantSelector() {
  const { current, activeVariant } = useUi();
  const visible = current === "collection";
  return (
    <nav className={`selector ${visible ? "is-visible" : ""}`} aria-label="Fragrances" inert={!visible}>
      <ul onKeyDown={(e) => rovingKeys(e, fragrances.length, activeVariant, goToVariant)}>
        {fragrances.map((f, i) => (
          <li key={f.id}>
            <a
              href={`#${f.id}`}
              data-index={i}
              aria-current={i === activeVariant ? "true" : undefined}
              tabIndex={i === activeVariant ? 0 : -1}
              onClick={(e) => {
                e.preventDefault();
                goToVariant(i);
              }}
            >
              <Swatch id={f.id} />
              <span className="selector__name">{f.name}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/* ------------------------------------------------------------ notes tabs */

const STAGES = [
  { key: "opening", label: "Opening" },
  { key: "heart", label: "Heart" },
  { key: "base", label: "Base" },
] as const;

export function NotesPanel() {
  const { notesVariant, notesStage } = useUi();
  const f = fragrances[notesVariant];
  const select = useCallback((i: number) => {
    story.notesVariant = i;
  }, []);
  return (
    <div className="notes">
      <div
        className="notes__tabs"
        role="tablist"
        aria-label="Choose a fragrance"
        onKeyDown={(e) => rovingKeys(e, fragrances.length, notesVariant, select)}
      >
        {fragrances.map((fr, i) => (
          <button
            key={fr.id}
            type="button"
            role="tab"
            id={`tab-${fr.id}`}
            aria-controls="notes-panel"
            aria-selected={i === notesVariant}
            tabIndex={i === notesVariant ? 0 : -1}
            data-index={i}
            onClick={() => select(i)}
          >
            <Swatch id={fr.id} />
            {fr.name}
          </button>
        ))}
      </div>
      <div id="notes-panel" role="tabpanel" aria-labelledby={`tab-${f.id}`} className="notes__panel">
        <p className="notes__family">
          {f.family} <span aria-hidden>·</span> {f.character.join(", ")}
        </p>
        <ol className="notes__stages">
          {STAGES.map((s, k) => (
            <li key={s.key} className={k === notesStage ? "is-active" : k < notesStage ? "is-past" : ""}>
              <h3 className="notes__stage">{s.label}</h3>
              <ul className="notes__list">
                {f.notes[s.key].map((n) => (
                  <li key={n.name}>
                    <span className="notes__dot" style={{ background: n.hue }} aria-hidden />
                    {n.name}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ object controls */

export function TurnControls() {
  const zone = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = zone.current;
    if (!el) return;
    let x0: number | null = null;
    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      x0 = e.clientX;
    };
    const move = (e: PointerEvent) => {
      if (x0 === null) return;
      story.spin += (e.clientX - x0) * 0.008;
      x0 = e.clientX;
    };
    const up = () => {
      x0 = null;
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);
  const turn = (dir: number) => {
    story.spin += dir * (Math.PI / 4);
  };
  return (
    <>
      <div ref={zone} className="turn-zone" aria-hidden />
      <div className="turn">
        <span className="turn__hint">Drag the object, or turn it</span>
        <button type="button" onClick={() => turn(-1)} aria-label="Turn the bottle left">
          ←
        </button>
        <button type="button" onClick={() => turn(1)} aria-label="Turn the bottle right">
          →
        </button>
      </div>
    </>
  );
}

/* ------------------------------------------------------------ 2.0 trio */

/** Cosmic 2.0: three bottles float around the pen spray; a tap sets the bottles spinning, the pen stays still. */
export function TrioSpin() {
  const spin = useCallback(() => {
    story.trioSpin = performance.now() / 1000;
  }, []);
  return (
    <button type="button" className="trio-hit" onClick={spin} data-fade="-0.12,0.04,0.5,0.62">
      <span className="trio-hit__hint">
        <span aria-hidden>↻ </span>Tap to spin the bottles
      </span>
    </button>
  );
}
