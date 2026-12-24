# Assets — origen, licencia y crédito

| Asset | Dónde | Origen | Licencia / crédito |
|---|---|---|---|
| Fotos de producto (9: 3 fragancias × 30/50/100 ml) | `public/products/*.webp` | Imágenes oficiales de kyliecosmetics.com (CDN de Shopify), recortadas con `scripts/cutouts.mjs` | © Kylie Cosmetics. Usadas sin fines comerciales en un portfolio; crédito visible en la escena del objeto y en el footer. Se usa la de 50 ml; las otras quedan para variantes futuras |
| Film del hero (Cosmic 2.0, versión cuadrada) | `public/video/cosmic-hero-film.mp4` + póster `public/photos/cosmic-hero-poster.webp` | Video de la página de producto de Cosmic 2.0 (CDN de Shopify, original 2160×2160, 11 s). Reencodeado a 1080×1080, H.264, 4,2 MB con `ffmpeg-static`; el póster es su primer cuadro (`scripts/media.mjs`) | © Kylie Cosmetics. Fondo del hero: la cara de Kylie, el vidrio en macro y el frasco chrome en el agua. Crédito visible en el aviso legal ("Campaign film and photography"). No se edita: sólo encuadre y máscara de borde |
| Foto de campaña de 2.0 | `public/photos/cosmic-2-0-campaign.webp` | Banner oficial `v1_kylie_cosmic-2.0_Launch_HP_banner_desktop` | © Kylie Cosmetics. Póster del video de 2.0 |
| Video de 2.0 (splash) | `public/video/cosmic-2-0-splash.mp4` | El mismo film de 2.0 en versión horizontal (original 2500×1406, 11 s). Reencodeado a 1600×900, 4,2 MB | © Kylie Cosmetics. Fondo de la colección cuando 2.0 está activo. Arranca en 3,2 s (`data-start`) para no repetir la cara del hero y hace loop desde ahí; mudo, sin precarga hasta acercarse a la colección |
| Foto rosa con sombra (Cosmic) | `public/photos/cosmic-pink-shadow.webp` | Foto oficial `cosmic_mobile_390x462-ratio.jpg` de la colección Cosmic (2000×2370), reducida a 1400 px | © Kylie Cosmetics. Panel detrás del frasco 3D de Cosmic en la colección: el frasco vivo tapa el de la foto y la sombra larga de la foto se lee como propia |
| Foto de tamaños de 2.0 → lapicera | `public/products/cosmic-2-0-pen.webp` | Foto oficial `v1a_cosmic-2.0_Launch_2UP_bottle_size_desktop` (tres frascos y la lapicera), recortada con IA local (`scripts/media.mjs`) | © Kylie Cosmetics. La lapicera del medio del trío de 2.0; los tres frascos usan la foto de producto de 2.0 |
| Foto "the scent" de 2.0 | `public/photos/cosmic-2-0-scent.webp` | Foto oficial `v1_cosmic-2.0_Launch_2UP_desktop` (frasco entre orquídea, pera, lavanda, sándalo y ámbar), 1600 px | © Kylie Cosmetics. Fondo de las notas de 2.0 |
| Fotos de ingredientes (11) | `public/ingredients/*.webp` | Fotos oficiales de los ingredientes de las páginas de 2.0 e Intense, recortadas con IA local (`scripts/ingredients.mjs`, `@imgly/background-removal-node`) | © Kylie Cosmetics. Cosmic (el original) no tiene fotos propias de ingredientes: usa las de Intense (mismas notas) y la madera de sándalo de 2.0 como cedro |
| Video de Intense | `public/video/cosmic-intense.mp4` | Video de la página de producto de Intense (original 4K, 10 s, 7,9 MB). Reencodeado a 1600×900, 0,4 MB | © Kylie Cosmetics. Fondo de la colección con Intense activo |
| Foto "the scent" de Intense | `public/photos/cosmic-intense-paint.webp` | Infografía oficial de Intense, recortada sin el texto | © Kylie Cosmetics. Fondo de las notas de Intense, donde el frasco 3D se hunde en la pintura |
| Charco de pintura y ondas (Intense) | código (`SceneCanvas.tsx`, `makePaintTextures`) | Procedural (degradados en canvas) | Propio |
| Intento de video con IA (zambullida) | `assets-in/media/intense-dive-ai-1.mp4` (no publicado) | Wan 2.2 I2V (Hugging Face Space) a partir de la foto "the scent" de Intense | No se usa: el frasco se deforma al final del clip. La zambullida se hizo en 3D en tiempo real |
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
- **Frasco en capas apiladas** (primer intento de darle grosor a la foto): se veían escalones. Se
  reemplazó por el sólido "inflado" de `photoSolid.ts` (superficie lisa calculada desde la silueta).

## Originales

Las imágenes originales descargadas y el GLB de Hunyuan están en `assets-in/` (excluido de git). Para
regenerar los recortes: `npm run cutouts`.
