# Caso SENVAIS — COSMIC concept study

**Tipo:** concepto no oficial, autoiniciado · **Rol:** diseño y desarrollo (Sofía Giraudo / SENVAIS)
**Stack:** Next.js, React Three Fiber, three.js · **Estado:** concepto local, sin publicar

## El desafío

Contar tres perfumes que comparten un mismo frasco escultórico sin caer en una tienda: una página que
se sienta como tener el objeto en la mano, con datos verificados y sin pretender ser la marca.

## La idea

*Una forma, tres atmósferas.* La historia va de la materia al objeto: un jarrón de arcilla que dos formas
suaves aprietan hasta volverse frasco ("pressed, not cut"), el frasco real en luz de estudio, y después
cada fragancia en su propio mundo: el color de su caja y sus notas convertidas en objetos que flotan
alrededor.

## Decisiones clave

- **Real donde importa.** El estudio 3D cuenta el proceso; desde que el frasco "nace", lo que se ve es la
  fotografía oficial (acreditada). Así la forma es exacta y el 3D se dedica a lo que sólo el 3D puede
  hacer.
- **Scroll nativo y HTML primero.** Todo el texto es DOM accesible; el canvas es la escenografía. Sin
  WebGL o con *reduced motion*, la página sigue entera.
- **Datos con fuente.** Notas, fechas y frases de la marca vienen de su sitio y de la prensa; lo que no
  se pudo confirmar se marca como tal.
- **Transparencia legal.** Aviso visible en el hero ("not the official website"), créditos de fotografía
  y el disclaimer del footer.

## Resultados (laboratorio)

- LCP ~0,85 s desktop / ~1,0 s mobile con CPU 4× y red lenta · CLS 0 · INP ≤ 104 ms.
- 18 tests unitarios y 16 checks E2E (accesibilidad, fallbacks, legal, vitals).
- Una pasada de rendimiento encontró y eliminó frames de hasta 215 ms (shaders y un gradiente CSS).

## Créditos

Producto, fotografía y marca COSMIC © Kylie Cosmetics, mostrados con fines de portfolio no comerciales.
Concepto, dirección de arte, 3D y desarrollo: Sofía Giraudo / SENVAIS.

> Unofficial concept experience — design & development by Sofía Giraudo / SENVAIS. Not affiliated with Kylie Cosmetics.
