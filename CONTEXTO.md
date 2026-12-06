# CONTEXTO.md — Resumen para retomar la conversación

> Pega o adjunta este archivo al empezar una conversación nueva con una IA.
> Detalle completo: `docs/diseno/2026-12-05-juego-mascota-diseno.md`. Reglas: `AGENTS.md`.

## Quién soy y cómo quiero que me ayudes

- Programador de frontend. Quiero **aprender**, no copiar y pegar.
- Respuestas directas y claras, en español, con atención a la ortografía (tildes).
- Al corregir código: señala la línea exacta, explica **por qué** fallaba y cambia solo lo necesario.

## El proyecto: EggPocket (nombre temporal)

Juego de mascota virtual para móvil (PWA): se elige 1 de 3 criaturas iniciales (planta, fuego, agua), se cuida su huevo, se cuida a la criatura, se entrena con minijuegos, sube de nivel, aprende movimientos, evoluciona y combate con amigos.

- **Para:** mi amigo y yo (y quizá el portafolio).
- **Equipo:** yo (frontend, escribo código a mano para aprender) y un amigo (backend, trabaja con IA). Cada uno trabaja en la capa que **menos** domina; revisa quien más la domina.
- **Stack:** React + TypeScript + Tailwind CSS (v4, plugin `@tailwindcss/vite`) + Vite + Vitest. Supabase desde la Fase 4.

## Decisiones tomadas

- **Descuido (opción B):** nunca muere. Si alguna necesidad baja de 25, se pone triste o sucia y no gana experiencia.
- **Necesidades:** saciedad, higiene, felicidad (0–100). Se guardan como `valor + marca de tiempo` y se calculan al leer. Nada de `setInterval` para el estado.
- **"Mimar":** acción gratuita (+10 felicidad, cada 30 min), para que la felicidad sea sostenible.
- **Energía:** 5 puntos, +1 cada 3 h. La gastan minijuegos y combates; sin energía, descansa. En combates asíncronos solo gasta quien ataca.
- **Experiencia:** de minijuegos y combates. Multiplicador por bienestar: ×0 (alguna necesidad < 25), ×1 normal, ×1,5 (todas > 70).
- **Minijuegos:** uno por estadística (PS, fuerza, defensa, velocidad) + uno general menos eficiente. Dan experiencia y puntos de entrenamiento. **Pendientes de diseñar.**
- **Tope blando:** hasta 100 puntos totales normal; después cada punto cuesta más (×2, ×3...); máximo 50 por estadística.
- **Puntos en cuartos:** enteros (1 punto = 4 unidades) para evitar errores de decimales.
- **Estadísticas finales:** no se guardan, se calculan (especie + nivel + puntos).
- **Una criatura por persona.**
- **Combates:** motor determinista con semilla. Primero asíncronos (contra una copia de la criatura del amigo controlada por la máquina); tiempo real más adelante. Mismo motor para todo.
- **Arte:** criaturas en SVG hechas con código, con expresiones según el ánimo.
- **Arquitectura:** `src/game/` en TypeScript puro (sin React, sin navegador, sin Supabase; el tiempo llega como `now`). Guardado a través de `SaveRepository`.
- **Orden:** primero todo en local (Fases 1–3) y después Supabase (Fase 4).
- **Código en inglés, textos de la interfaz en español.**
- **Git:** una rama corta por tarea (`feat/...`, `fix/...`), PR con 1 revisión del otro, CI en verde, `main` protegida. Commits _Conventional Commits_ en español. Merge con merge commit (conserva todos los commits); para ver un commit por PR: `git log --oneline --first-parent main`.
- **PWA (manifest + iconos):** al final de la Fase 1, cuando estén decididos el nombre y las criaturas.

## Fases

0. Repositorio, herramientas, CI, despliegue
1. Elegir inicial, huevo, necesidades, guardado local, SVG bebés
2. Energía, minijuegos, experiencia, niveles, movimientos, evolución
3. Motor de combate + combate contra la máquina
4. Supabase: cuentas, tablas, RLS, Edge Functions, amigos, combates asíncronos
5. Combates en tiempo real, notificaciones

## Reparto de la Parte 1 (preparar el proyecto)

| Tarea                                                     | Escribe | Revisa |
| --------------------------------------------------------- | ------- | ------ |
| Repositorio, colaborador y proteger `main`                | Yo      | —      |
| Vite + React + TS + Tailwind, oxlint, Prettier y carpetas | Yo      | Amigo  |
| Vitest + CI con GitHub Actions                            | Yo      | Amigo  |
| Despliegue con URL por PR                                 | Amigo   | Yo     |

## Pendiente de decidir (con mi amigo)

1. **Repositorio y despliegue.** Ahora mismo es **público**, porque la protección de ramas solo es gratis en repositorios públicos. Con público, el despliegue gratuito puede ser Vercel, Netlify o Cloudflare Pages. Si se pasa a privado: solo Cloudflare Pages (probar antes) y la protección de `main` dejaría de funcionar sin GitHub Pro.
2. Repartir las partes de las fases 1–5 (tablas en el apartado 8.1 del diseño). Las criaturas en SVG (1.6) probablemente las haga el amigo.
3. Nombre definitivo del juego (temporal: EggPocket, repositorio `egg-pocket`).
4. Las 3 criaturas iniciales (hay nombres provisionales).
5. Los 5 minijuegos.
6. Auto-merge: de momento a mano, para aprender. Más adelante, decidir si se activa.
7. Elegir el icono entre los bocetos.

## Cómo trabajamos

- **Tareas:** issues de GitHub (#2–#53), con título "código · nombre" (por ejemplo, "1.1 · Contrato de tipos" es la issue #6). En la descripción, "Depende de" usa el código de la tarea, no el número de issue.
- **Tablero:** GitHub Projects "EggPocket" (pestaña Projects del repositorio). Columnas: Backlog (pendiente) → Ready (se puede empezar) → In progress → In review → Done.
- **Coger una tarea:** asignármela, moverla a In progress y crear la rama con el número de la issue (`feat/6-contrato-de-tipos`).
- **Terminar:** PR con qué cambia, por qué y `Closes #N`. El tablero la pasa solo a In review y, al fusionar, a Done.
- **Después de cada merge:** `git switch main`, `git pull` y borrar la rama local.
- **A mano solo:** mover a Ready (cuando sus dependencias están en Done) y a In progress (al cogerla).

## Estado actual

- ✅ Repositorio `egg-pocket` en GitHub (público), amigo como colaborador.
- ✅ `main` protegida con un ruleset: PR obligatorio con 1 aprobación, anula aprobaciones antiguas, conversaciones resueltas, sin force push ni borrado.
- ✅ 52 issues creadas (#2–#53) con etiquetas por fase y capa. #2 (0.1) cerrada.
- ✅ Tablero configurado: workflows automáticos, amigo como Admin.
- 🔄 PR #1 (`chore/setup-proyecto`, issue #3, tarea 0.2): Vite + React + TS + Tailwind v4, Prettier, oxlint, limpieza de la plantilla, carpetas con `.gitkeep` y documentos. Esperando revisión.

## Siguiente paso

1. Fusionar el PR #1 con merge commit tras la aprobación (lo hago yo, para aprender).
2. Pasar a Ready: #4 (0.3 CI), #5 (0.4 Despliegue) y #6 (1.1 Contrato de tipos).
3. **Yo: CI (#4)**, rama `chore/4-ci`. Instalar Vitest, script `test` con `--passWithNoTests`, `.github/workflows/ci.yml` (npm ci, lint, typecheck, format:check, test, build). Después, añadir "Require status checks to pass" al ruleset de `main`.
4. **Amigo: despliegue (#5)**, cuando decidamos el proveedor.
