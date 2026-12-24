# CLAUDE.md — cosmic-concept

Concepto no oficial de landing inmersiva para COSMIC by Kylie Jenner (portfolio SENVAIS de Sofía Giraudo).
Ver también `AGENTS.md` (reglas de Next.js generadas por `next dev`).

## Reglas de seguridad del entorno (obligatorias, definidas por Sofía el 2026-12-24)

- Trabajar **solo dentro de esta carpeta** (`C:\Users\sofia\cosmic-concept`).
- **No tocar** `C:\Windows`, el registro, los drivers, los servicios ni el antivirus.
- **No usar ni pedir** permisos de administrador.
- **No instalar, borrar ni mover nada fuera del proyecto** sin explicarlo antes y esperar el OK de Sofía.
- **Si algo de Windows falla, no intentar arreglarlo:** frenar y avisar.

Contexto: el 2026-12-24 a las 03:21 Avast puso en cuarentena `System32\whoami.exe` (IDP.SideLoad.whoami1)
y faltó `System32\version.dll`, lo que impidió abrir Chrome y arrancar la PC. Ningún comando de este
proyecto tocó esos archivos, pero las reglas de arriba aplican siempre.

## Convenciones del proyecto

- Repo de portfolio: commits **sin** `Co-Authored-By` de Claude; flujo rama → PR. No hacer push ni publicar sin pedido explícito.
- Respuestas a Sofía en español rioplatense. La landing está en inglés; la documentación en `docs/` en español.
- No publicar el sitio ni crear deploys automáticamente.
- Datos de producto solo verificados (`src/data/fragrances.ts`, fuentes en `docs/research.md`); lo no confirmado se marca como tal.
