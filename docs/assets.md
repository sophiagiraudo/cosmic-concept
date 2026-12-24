# Assets — origen, licencia y crédito

| Asset | Dónde | Origen | Licencia / crédito |
|---|---|---|---|
| Fotos de producto (9: 3 fragancias × 30/50/100 ml) | `public/products/*.webp` | Imágenes oficiales de kyliecosmetics.com (CDN de Shopify), recortadas con `scripts/cutouts.mjs` | © Kylie Cosmetics. Usadas sin fines comerciales en un portfolio; crédito visible en la escena del objeto y en el footer. Se usa la de 50 ml; las otras quedan para variantes futuras |
| Escaneo del frasco | `public/models/cosmic-body.bin` | Generado con Hunyuan3D-2.1 (Hugging Face) a partir de la foto oficial del 2.0 sin tapa; limpiado con `scripts/prepare-bottle.mjs` (aplanado de base y cuello, Taubin, meshoptimizer a 24k triángulos) | Malla derivada de una foto © Kylie Cosmetics. Se usa sólo como estudio en la secuencia de modelado |
| Perfil medido del frasco | `src/components/scene/bottleForm.ts` | 97 filas de ancho medidas sobre la foto frontal oficial de Intense | Propio (medición) |
| Jarrón de arcilla, formas, objetos de notas | código (`bottleForm.ts`, `Ingredients.tsx`) | Procedural | Propio |
| Pósters / estáticos sin WebGL | `public/renders/*.webp` | Capturas del canvas con `scripts/posters.mjs` | Propio; las escenas 03–06 incluyen la foto oficial (© Kylie Cosmetics) |
| Imagen Open Graph | `public/og.jpg` | Captura de la escena del objeto | Incluye foto © Kylie Cosmetics |
| Swatches | `public/swatches/*.png` | `scripts/swatches.mjs` | Propio |
| Figtree | `next/font/google` | Google Fonts | SIL Open Font License |
| Courier Prime | `next/font/google` | Google Fonts | SIL Open Font License |
| Grano de película | CSS (SVG `feTurbulence` inline) | Propio | — |

## Descartados

- **Meshy**: el plan gratis no deja descargar el modelo.
- **GLB de ChatGPT** (`Cosmic_Rosa_v1`): tapa demasiado grande, sin la ranura, vidrio y líquido superpuestos.
- **Foto de campaña de Kylie** ("DREAM AND SCENT"): todavía no está en el proyecto. Si se suma, va con
  crédito y sin alterar la cara.

## Originales

Las imágenes originales descargadas y el GLB de Hunyuan están en `assets-in/` (excluido de git). Para
regenerar los recortes: `npm run cutouts`.
