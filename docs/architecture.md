# Arquitectura

**Stack:** Next.js 16 (App Router, `output: "export"`, sitio estático), React 19, TypeScript, three.js
0.188 con @react-three/fiber 9 y drei 10. Tests con Vitest (unitarios) y Playwright sobre el Chrome
instalado (E2E).

## Principios

1. **El HTML es la página.** Todo el texto, los títulos y los controles son DOM semántico, legible sin
   JavaScript y sin WebGL. El canvas es decoración (`aria-hidden`).
2. **Scroll nativo.** No hay scroll virtual ni bloqueo de rueda. Cada escena es una `<section>` alta con
   un bloque *sticky*; el progreso de cada una se lee del scroll real.
3. **Un solo canvas, un solo loop.** Un canvas fijo de fondo; la escena entera es una función del estado.

## Flujo de datos

```
scroll / resize ──► ScrollDirector (1 rAF)
                     ├─ story.progress[scene] (0..1 por escena)   ← src/lib/timeline.ts (puro)
                     ├─ fades del DOM (data-fade) y colores del fondo
                     └─ snapshot UI (escena actual, variante) ──► useSyncExternalStore ──► ui.tsx
story (mutable) ──► computePose(story) (src/lib/pose.ts, puro) ──► useFrame: amortigua y aplica
```

- `story` es un objeto mutable compartido: el loop de render lo lee sin re-renders de React.
- La UI (capítulo, selector, pestañas) se suscribe a un *snapshot* que sólo cambia cuando cambia algo
  visible.
- `pose.ts` traduce progreso → pose (posición, rotación, morph, opacidad de la foto, etc.). Es puro y
  tiene tests.

## El frasco

- **Escenas 01–02 (estudio 3D):** `BottleForm` interpola por vértice entre el jarrón de arcilla y el
  frasco. El frasco usa el escaneo (`cosmic-body.bin`) separado en una forma lisa más un campo de
  hendiduras, así el "apretón" de las manos las hace aparecer. Si el escaneo no carga, queda el perfil
  medido (97 filas de la foto oficial).
- **Escenas 03–06 (foto real):** planos con la fotografía oficial recortada, mezclados con
  `pose.photo`. El cambio de variante achica el plano de canto y cambia la textura en el punto medio.
- **Mundos de notas:** `Ingredients.tsx`, objetos procedurales por fragancia, visibles en colección y notas.

## Rendimiento

- Póster estático (`public/renders/hero*.webp`, ~10 KB) como primer pintado; el canvas entra con
  `requestIdleCallback` (timeout 1,5 s) y hace un fundido cuando el primer frame está listo.
- `PerformanceMonitor` baja el DPR a 1 y apaga extras si los fps caen.
- `Warmup.tsx`: en un momento ocioso renderiza toda la escena una vez, fuera de pantalla, para compilar
  shaders y subir texturas antes de que alguien llegue a cada escena.
- Los swatches son PNG chiquitos: el primer `radial-gradient` CSS costaba un frame de ~180 ms.
- Textos del hero visibles desde el CSS (no esperan al JS), así son el LCP.

## Fallbacks

- **Sin WebGL** (o `?nowebgl`): clase `no-webgl`, no se monta el canvas, cada escena muestra su estático.
- **Reduced motion**: clase `reduced-motion`; sin giros ni flotación, el selector salta sin animación.
- **Mobile** (≤ 760 px): layout propio, estáticos `-m`, cámara y escalas ajustadas.

## Scripts

| Script | Qué hace |
|---|---|
| `scripts/cutouts.mjs` | Recorta las fotos oficiales (fondo por fila + flood fill + feather) a WebP con alfa |
| `scripts/prepare-bottle.mjs` | Limpia el GLB de Hunyuan y lo escribe como binario compacto |
| `scripts/swatches.mjs` | Genera los swatches PNG |
| `scripts/posters.mjs` | Captura estáticos, screenshots y `og.jpg` desde el build |
| `scripts/e2e.mjs` | E2E + Web Vitals de laboratorio |
| `scripts/lib/serve.mjs` | Servidor estático mínimo para `out/` |
