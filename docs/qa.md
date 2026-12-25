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
- **E2E (`scripts/e2e.mjs`):** 16/16 en la última corrida (24/12/2026, tras la pasada de transiciones). El check de INP de desktop es intermitente en el headless; ver la nota de Web Vitals.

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
| Desktop 1440×900 | 1,69–2,03 s (el wordmark del hero) | 0,000 | 152–688 ms; ver nota |
| Mobile 390×844, CPU 4×, ~1,6 Mbps / 150 ms | 1,70–1,78 s (el wordmark del hero) | 0,000 | 88–120 ms |

Medido el 24/12/2026 tras la pasada de feedback (film completo a 1920 px, retrato, frasco abierto,
wordmark en Poppins). El LCP subió de ~1 s a ~1,7 s en desktop: con la caché fría, el primer pintado
en Chrome headless llega a los ~1,65 s **también en la versión anterior** medida con el mismo script
(1656 ms en las dos), así que la diferencia con las corridas viejas es de condiciones del laboratorio,
no del código. Cumple el objetivo de 2,5 s.

**Nota sobre el INP de desktop: falla en el laboratorio, no en Chrome real.** En Chrome headless
(gráficos y composición por software, SwiftShader) el check de desktop da 152–688 ms en la tecla Tab
del skip link; casi todo es *presentation delay* (input delay y procesamiento ≈ 0 ms): el cuadro
siguiente tarda en dibujarse. Lo que se probó:
- Ni el tamaño del film (1600 o 1920 px), ni la fuente, ni las animaciones del retrato y del bokeh,
  ni el filtrado anisotrópico, ni la subida de texturas lo cambian.
- Sí ayudaron, y quedaron: compilar y precalentar el 3D **de a partes**, cada una en su propio momento
  libre (`Warmup.tsx`), subir las texturas una por una (`upload.ts`) y montar el 3D recién después del
  primer pintado y de la carga (`ScrollDirector.tsx`). Antes de eso el INP era de 0,8–1,2 s y el scroll
  con rueda podía quedar bloqueado.

En Chrome real con GPU, la misma secuencia (scroll, volver arriba, Tab) no registra ninguna
interacción de más de 104 ms (umbral del buffer de Event Timing). El umbral del test no se tocó: el
check queda en rojo, y conviene confirmarlo con datos de campo (CrUX / RUM) ahora que el sitio está
publicado.

Objetivo del brief: LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1. LCP y CLS cumplen en laboratorio; el INP
cumple en mobile, y en desktop el headless por software lo da a veces por encima del umbral.

Última corrida (pasada de transiciones: sin giro del frasco, fundido hacia la foto rosa, quita del
control de giro): 16/16, desktop LCP 1020 ms, CLS 0, INP 152 ms; mobile LCP 1392 ms, CLS 0, INP 80 ms.
Una sola corrida no prueba que el INP de desktop quedó resuelto: sigue siendo intermitente.

### Mejoras de rendimiento de esta pasada (film, fotos y trío)

- Films reencodeados a resolución web: el film de 2.0 (hero y colección, el mismo archivo) a 1920×1080, CRF 21, 9,6 MB, para que a pantalla completa no se vea blando;
  Intense 4K → 1600×900, 0,4 MB.
- Las capas de fondo en opacidad 0 se sacan de la composición (`visibility: hidden`), y las fotos de
  fondo se piden recién al acercarse a la colección (`data-src`).
- `Warmup.tsx`: compila con `compileAsync` (en paralelo donde la GPU lo soporta) y arranca a los
  300 ms de montada la escena, durante la carga, en vez de a los 1,8 s.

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
