# COSMIC — concept study

An immersive, **unofficial** concept landing for the COSMIC fragrance collection by Kylie Jenner
(Cosmic, Cosmic 2.0, Cosmic Intense), made as a portfolio study for SENVAIS.

> Unofficial concept experience — design & development by Sofía Giraudo / SENVAIS. Not affiliated with Kylie Cosmetics.

The page is a single scroll in six scenes: **silhouette → matter becomes form (clay vase → bottle) →
the object → the collection → the notes → together**. The sculpting sequence is a real-time 3D study.
From the object scene on, the bottles are the official product photographs (credited on the page),
surrounded by small sculpted objects that evoke each fragrance's listed notes.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # static export to out/
npm start            # serves out/ on http://localhost:4600
```

## Checks

```bash
npm run typecheck
npm run lint
npm test             # unit tests (timeline maths, bottle geometry)
npm run build && npm run test:e2e   # end-to-end + lab Web Vitals, uses the installed Chrome
npm run posters      # re-render public/renders/*, docs/screenshots/*, public/og.jpg (after build)
```

The E2E suite uses the Chrome already installed on the machine (`channel: "chrome"`), so it does not
download Playwright browsers.

## Lab results (2026-12-24, production export, local)

| | LCP | CLS | INP (worst interaction) |
|---|---|---|---|
| Desktop 1440×900 | ~0.85 s | 0.000 | 64–104 ms |
| Mobile 390×844, 4× CPU, ~1.6 Mbps / 150 ms | ~1.0 s | 0.000 | 48–56 ms |

These are **lab** numbers from `scripts/e2e.mjs` on one machine (AMD Radeon integrated GPU), not field
data. See `docs/qa.md` for method, runs and known limits.

## Structure

```
src/app/            page (all scenes and copy), layout (fonts, metadata), globals.css
src/components/     ScrollDirector (native scroll → story state), ui (chapter, selector, notes tabs)
src/components/scene/
  SceneCanvas.tsx   the one WebGL canvas: rig, camera, lights, product photo planes, trio
  bottleForm.ts     measured bottle profile, clay vase, morph and dent field
  Ingredients.tsx   per-fragrance note objects (procedural)
  Warmup.tsx        off-screen pre-render so no scene stalls on first view
src/lib/            timeline maths, story state, pose functions
src/data/           verified product data, with sources and open questions
scripts/            cutouts, bottle scan prep, swatches, posters, e2e
docs/               research, references, art direction, assets, architecture, QA, case study
```

## Docs (Spanish)

- [docs/research.md](docs/research.md) — product facts and sources
- [docs/references.md](docs/references.md) — design references
- [docs/art-direction.md](docs/art-direction.md) — concept, scenes, colour, type, motion
- [docs/assets.md](docs/assets.md) — every asset, where it came from, licence and credit
- [docs/architecture.md](docs/architecture.md) — how it is built
- [docs/qa.md](docs/qa.md) — accessibility, performance and test results
- [docs/case-study.md](docs/case-study.md) — SENVAIS case-study summary

Not deployed. Product names, photography and the COSMIC trademark belong to Kylie Cosmetics.
