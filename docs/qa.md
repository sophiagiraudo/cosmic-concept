# QA — accesibilidad, rendimiento y tests

Fecha: 2026-12-24. Build de producción (`out/`) servido en local. Máquina: Windows 10, GPU AMD Radeon
integrada (ANGLE / D3D11), Chrome estable en modo headless vía Playwright.

## Cómo correrlo

```bash
npm run typecheck && npm run lint && npm test
npm run build && npm run test:e2e     # escribe docs/e2e-results.json
```

## Resultados

- **Typecheck / lint:** sin errores.
- **Unit (Vitest):** 18/18. Matemática del timeline, contraste WCAG AA de cada paleta y geometría del
  frasco (posiciones finitas en todo el morph; el cuerpo va de la base al cuello y la tapa llega a la
  altura total).
- **E2E (`scripts/e2e.mjs`):** 16/16 en las últimas 10 corridas seguidas.

| Check E2E | |
|---|---|
| Disclaimer exacto del footer | ✔ |
| Aviso "not the official website" visible en el hero | ✔ |
| Crédito "© Kylie Cosmetics" | ✔ |
| Un solo `h1`, cada escena con `aria-labelledby` | ✔ |
| Sin audio, sin checkout ni "add to bag" | ✔ |
| La escena WebGL arranca | ✔ |
| El scroll nativo no se secuestra | ✔ |
| Skip link es el primer foco con Tab | ✔ |
| Selector: click y flechas del teclado | ✔ |
| Pestañas de notas (tablist ARIA) | ✔ |
| Sin errores de runtime | ✔ |
| Mobile 390 px sin scroll horizontal | ✔ |
| Sin WebGL: se ven los estáticos, no hay canvas | ✔ |
| Reduced motion detectado | ✔ |

## Web Vitals (laboratorio)

| | LCP (elemento) | CLS | INP (peor interacción) |
|---|---|---|---|
| Desktop 1440×900 | 1,12–1,14 s (foto de campaña del hero) | 0,000 | 96–104 ms |
| Mobile 390×844, CPU 4×, ~1,6 Mbps / 150 ms | 1,33–1,51 s (foto de campaña del hero) | 0,000 | 64–80 ms |

Con la foto de campaña en el hero, el LCP pasó a ser la imagen (antes era el título). Sigue debajo del
objetivo con margen. Medido en 3 corridas seguidas, 16/16 checks en cada una.

Objetivo del brief: LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1. **Cumple en laboratorio.** No son datos de
campo (no hay deploy ni usuarios reales): conviene medir con CrUX / RUM si se publica.

### Problemas encontrados y corregidos en esta pasada

1. **INP de 270–350 ms intermitente.** Con una sonda de *long animation frames* se vio que la primera
   entrada a cada escena costaba un frame largo: colección 180 ms, notas 90–215 ms, cierre 54 ms.
   - Notas y cierre: compilación de shaders y subida de texturas → `Warmup.tsx` (render fuera de
     pantalla en un momento ocioso, más `gl.compile` para las variantes de pantalla).
   - Colección: pasaba **también sin WebGL**. Biseccionando el CSS: el primer pintado de los swatches con
     `radial-gradient`. Se reemplazaron por PNG de 3–4 KB. Ahora no queda ningún frame > 40 ms al
     recorrer las seis escenas.
2. **El hero no era candidato a LCP**: los textos con `data-fade` arrancaban en `opacity: 0` hasta el
   JS. Ahora los que están visibles en el scroll 0 se pintan desde el CSS (también sin JS).
3. **El canvas podía no arrancar** si el navegador nunca quedaba ocioso: `requestIdleCallback` ahora
   tiene timeout de 1,5 s.
4. **Medición de LCP en mobile:** un scroll programático del test extendía el LCP a 6,4 s (el
   navegador no corta el LCP con scrolls sintéticos). El test ahora lee el LCP antes de interactuar.

## Accesibilidad (revisión manual)

- Todo el contenido es HTML; el canvas es `aria-hidden`.
- Skip link a la colección; selector con teclado (flechas, Home, End) y `aria-current`.
- Pestañas de notas con `role="tablist"`, `aria-selected`, `aria-controls`, roving tabindex.
- Elementos con fade que reciben foco se fuerzan visibles (`:focus-within`).
- El selector fuera de su escena queda `inert` (no se puede tabular a algo invisible).
- `alt` de los estáticos describe la imagen y acredita la foto.
- *Reduced motion* respetado en JS y CSS.

## Screenshots

`docs/screenshots/` — las seis escenas y las tres variantes, en desktop (1600×1000) y mobile (`-m`,
760×1100, WebP): `hero`, `form`, `object`, `cosmic`, `cosmic-2-0`, `cosmic-intense`, `notes`, `closing`.

## Pendiente / límites conocidos

- El frasco de las escenas 01 y 03–06 es la **foto oficial proyectada sobre un sólido liso** calculado
  desde la silueta (`photoSolid.ts`): gira hasta ~35° y nunca queda de canto. No es un modelo 3D exacto;
  a ángulos mayores se notaría el estiramiento del borde.
- El video de 2.0 pesa 7,5 MB (no había ffmpeg para recomprimirlo). Se carga recién al acercarse a la
  colección y no afecta el LCP, pero conviene una versión más liviana si se publica.
- Probado sólo en Chrome (Windows). Falta Safari / iOS y Firefox.
- Sin lector de pantalla real (NVDA / VoiceOver) en esta pasada; sólo revisión de semántica y ARIA.
- La secuencia 3D (escenas 01–02) usa vidrio por transmisión: en GPUs muy débiles el `PerformanceMonitor`
  baja la calidad, pero no se midió en un teléfono real.
