# Investigación — producto y marca

Relevado el 2026-12-24 en un navegador real (kyliecosmetics.com y prensa). Los datos que usa la página
viven en `src/data/fragrances.ts`; cada fragancia tiene allí sus fuentes y una lista `unconfirmed` con
lo que **no** se pudo verificar. Regla del proyecto: si no hay fuente, no se afirma.

## Catálogo

Tres fragancias distintas. Tamaños, pen sprays, recargas y sets son formatos, no fragancias nuevas.

| | Cosmic | Cosmic 2.0 | Cosmic Intense |
|---|---|---|---|
| Lanzamiento | 7 mar 2024 | 2025 (registro de la tienda: 27 feb 2025) | 21 ene 2026 (sitio), 25 ene 2026 (Ulta) |
| Familia | Ambery floral | Floral amber | Ambery gourmand |
| "About the scent" | warm, comforting, enveloping | fresh, bright, sweet | creamy, warm, rich |
| Frasco (según marca) | vidrio escultórico, tapa esfera reflectante | "chrome edition of our original sculptural bottle" | "fiery red sculptural bottle" |

Las notas se transcriben tal como las lista la marca (en minúscula y con sus palabras: *accord*,
*essence*). Un *accord* es una impresión compuesta, no un ingrediente: la página lo aclara.

## Fuentes

- kyliecosmetics.com — páginas de producto de las tres fragancias y el bloque "the cosmic universe".
- Cosmetics Business — *Kylie Cosmetics unveils debut perfume Cosmic* (2024-03-04).
- The Zoe Report — entrevista *Scent Stories* (2024-03-07).
- Cosmetics Business — *Kylie Cosmetics unveils third fragrance Cosmic Intense* (2026-01-12), que también resume 2.0.
- The Moodie Davitt Report — *Coty expands Kylie Cosmetics fragrance offer with Cosmic Intense* (2026-01-28).

URLs completas en `src/data/fragrances.ts`.

## La forma: del jarrón al frasco

- Un clip (repost en Instagram de @letsgossip, reel `DS_pU75gNp7`) muestra a Kylie y Kendall abrazando
  un jarrón alto de arcilla en un taller de cerámica. Según la prensa (Dazed), ese jarrón fue un regalo
  para Kris, **no** el molde del frasco. La página lo usa sólo como **metáfora** ("Pressed, not cut"),
  sin afirmar que el frasco salió de ahí.
- La marca describe el frasco como "a piece of art from another world", hecho "to fit perfectly in the
  palm of your hand". Esas frases se citan textuales en el código y no se inventan otras.

## Colores de caja

Los fondos siguen las cajas tal como se ven en la fotografía de marca y en las capturas de referencia
de Sofía: Cosmic, malva / rosa viejo; 2.0, negro → durazno; Intense, rojo. Son colores **elegidos a ojo**,
no una especificación oficial (queda anotado en `unconfirmed`).

## Tipografía de marca

El sitio oficial usa **TT Chocolates** (lo muestra el inspector del navegador). Es una fuente comercial
de TypeType, así que la página usa **Figtree** (OFL), una geométrica parecida, en minúscula como la marca.
Para las etiquetas de etapa de las notas se usa **Courier Prime**, como guiño a las etiquetas de
máquina de escribir de la fotografía de ingredientes.

## Lo que no se pudo confirmar

- Cada tamaño (30 / 50 / 100 ml) tiene una forma de frasco ligeramente distinta (Cosmetics Business). El
  estudio 3D modela una sola forma aproximada; la fotografía oficial usada es la de 50 ml.
- Notas de base de Intense: el resumen dice "vanilla and musk accord" y el bloque de notas "vanilla
  musk accord". Se usa el bloque de notas.
- El pen spray de 10 ml de Intense aparece en prensa, pero no se vio en la tienda.
- Texturas y tipografía de las cajas.
