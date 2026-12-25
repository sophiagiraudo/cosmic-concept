# Dirección de arte

## Idea

**Una forma, tres atmósferas.** Las tres fragancias comparten el mismo frasco escultórico: lo que cambia
es la luz, el material y el mundo que las rodea. La página cuenta eso en una sola tirada de scroll: de
la materia (arcilla) a la forma, del objeto a la colección, de la colección a las notas.

## Escenas

| # | Escena | Qué pasa | Qué se ve |
|---|---|---|---|
| 01 | Silhouette | Apertura | El frasco aparece desde la oscuridad, "cosmic" en grande y el aviso legal visible |
| 02 | Matter | La materia se vuelve forma | Un jarrón de arcilla entre dos formas suaves que lo aprietan y lo vuelven frasco (estudio 3D) |
| 03 | Object | "Pressed, not cut" | El frasco real (foto oficial) con *callouts* ("An orb for a cap"); al final se funde en la foto rosa oficial, encuadrado sobre el frasco fotografiado |
| 04 | Collection | Selector de 3 variantes | Cada fragancia con su fondo de caja y su mundo de objetos; el frasco "da vuelta la carta" al cambiar |
| 05 | Notes | Opening → heart → base | Pestañas por fragancia; partículas por etapa y objetos de notas |
| 06 | Together | Cierre | Los tres frascos juntos y el link a kyliecosmetics.com |

## Color

Fondos tomados de las cajas (elegidos a ojo, ver `research.md`):

| | Arriba | Abajo |
|---|---|---|
| Cosmic | `#ead4d8` | `#bf8e9b` |
| Cosmic 2.0 | `#050506` | `#5e3b32` |
| Cosmic Intense | `#6e0910` | `#c4141d` |

El texto de cada paleta pasa contraste WCAG AA (lo verifica `tests/timeline.test.ts`).

## Tipografía

- **Figtree** (variable, OFL) para display y texto, en **minúscula** en los títulos, como la marca.
  Sustituye a TT Chocolates, la fuente del sitio oficial, que es comercial.
- **Courier Prime** para las etiquetas de etapa (opening / heart / base), como las etiquetas de máquina
  de escribir del bodegón de ingredientes de la marca.

## Mundos por fragancia

Objetos 3D procedurales que evocan las notas listadas (no son fotos ni modelos de terceros):

- **Cosmic**: pétalos de peonía, flores de jazmín, rodajas de naranja sangría, ámbar, vainas de vainilla, varas de cedro.
- **Cosmic 2.0**: peras, granos de pimienta rosa, jazmín (orquídea de vainilla), ramitas de lavanda, ámbar, sándalo.
- **Cosmic Intense**: gotas de laca roja, naranja sangría, ámbar, benjuí, vainilla.

Entran flotando desde afuera cuando se elige la fragancia, giran despacio y se quedan quietos con
*reduced motion*.

## Movimiento

- Scroll nativo; nada se secuestra. Las poses se amortiguan para que el objeto "respire".
- Cambio de variante: el frasco gira de canto (escala horizontal `|cos(π·t)|`) y la foto cambia cuando
  está de perfil.
- *Reduced motion*: sin giros ni flotación; los cambios son cortes.

## Lenguaje

Inglés simple, frases cortas, sin jerga técnica en la interfaz. Nada de citas inventadas: cuando se cita a
la marca, es textual y está en `src/data/fragrances.ts`.
