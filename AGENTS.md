# AGENTS.md

Reglas comunes para **todas las IA y personas** que trabajan en este proyecto.
Si una regla de aquí choca con tu configuración por defecto, **manda este archivo**.

## Antes de empezar cualquier tarea

1. Lee `PROJECT_STRUCTURE.md` para saber dónde está cada cosa. **No explores todo el repositorio** si el mapa ya responde.
2. Si la tarea toca mecánicas del juego, consulta `docs/diseno/2026-12-05-juego-mascota-diseno.md`. Es la fuente de verdad del diseño.
3. Si algo del diseño no está claro o no está decidido, **pregunta**. No inventes mecánicas ni números.

## Qué es el proyecto: EggPocket (nombre temporal)

Juego de mascota virtual para móvil (PWA) con criaturas: cuidados, niveles, evoluciones, minijuegos que entrenan estadísticas y combates entre amigos.

- **Stack:** React + TypeScript + Tailwind CSS + Vite. Tests con Vitest.
- **Backend (desde la Fase 4):** Supabase (PostgreSQL, Auth, RLS, Edge Functions, Realtime).

## Prohibido

- Hacer _push_ directo a `main`.
- Subir secretos: archivos `.env`, claves de servicio de Supabase (`service_role`), tokens.
- Usar `any` en TypeScript (si de verdad hace falta, `unknown` y comprobar el tipo).
- Añadir dependencias nuevas sin justificarlo en el PR.

## Arquitectura: reglas que no se rompen

1. **`src/game/` es TypeScript puro.** No importa React, ni APIs del navegador (`window`, `localStorage`, `Date.now()`), ni Supabase. Es el mismo código que se ejecutará en el servidor (Edge Functions, Deno).
2. **El tiempo se pasa como parámetro.** Las funciones de juego reciben `now: number` (milisegundos) en lugar de llamar a `Date.now()`. Así se pueden probar con cualquier instante.
3. **Nada de temporizadores para el estado del juego.** Necesidades y energía se guardan como `valor + marca de tiempo` y se calculan al leer. `setInterval` solo para refrescar la pantalla.
4. **Sin decimales en los datos del juego.** Se usan enteros. Los puntos de entrenamiento se guardan en cuartos (1 punto = 4 unidades).
5. **No se guardan datos derivados.** Las estadísticas finales se calculan (especie + nivel + puntos de entrenamiento), no se almacenan.
6. **El azar siempre con semilla.** Nunca `Math.random()` en `src/game/`; usar el generador de `src/game/rng.ts`.
7. **Los datos fijos van en `src/game/data/`** (especies, movimientos, evoluciones), no en la base de datos.
8. **El acceso a datos pasa por `SaveRepository`.** Los componentes no usan `localStorage` ni Supabase directamente.

## Estilo de código

- **Identificadores en inglés** (variables, funciones, tipos, archivos, columnas de la base de datos).
- **Textos visibles para el usuario en español, con ortografía correcta: tildes, ñ, signos de apertura (¿ ¡).** Revisa cada texto antes de terminar.
- TypeScript en modo `strict`.
- Componentes funcionales con _hooks_. Un componente por archivo, nombre en `PascalCase`.
- Exportaciones con nombre (`export function`), no `export default`.
- Estilos con clases de Tailwind. Nada de CSS suelto salvo en el archivo global.
- _Mobile-first_: diseñar primero para 375 px de ancho. Zonas táctiles de al menos 44×44 px.
- **Todas las pantallas se adaptan a cualquier móvil desde el principio,** no se arreglan después. Tienen que verse bien en cualquier móvil de 320 a 440 px de ancho, con el zoom al 100 %. Los tamaños grandes (criaturas, huevos, Oak, paisajes) se calculan a partir del espacio que hay (`%`, `cqw`/`cqh`, `min()`), no con píxeles fijos. Los textos pueden pasar a otra línea sin romper el cuadro. Antes de dar una pantalla por terminada, se mira en la página de pruebas (`/?pruebas`) en todos sus tamaños.
- **El juego se instalará como PWA.** Sin la barra del navegador la pantalla es más alta: comprueba cada pantalla en los dos casos (por ejemplo, 440×763 en Safari y unos 440×894 instalada). No fijes posiciones pensando en un solo alto; reparte el espacio que sobra.
- **Hueco libre abajo, solo en iPhone: 50 px.** Con la app instalada, debajo de los botones y los cuadros solo se ve el fondo, en todas las pantallas, y todos acaban a la misma altura.
  - **iPhone:** el juego llega hasta el final de la pantalla, y ahí están la raya del móvil y las esquinas redondeadas, que cortan los cuadros. Son los 16 px de siempre más los 34 que reserva el iPhone (`env(safe-area-inset-bottom)`).
  - **Android:** no se sube nada, se quedan los 16 px. Ya tiene su propia franja negra debajo del juego y no lo necesita; si se subiera, los botones quedarían demasiado altos.
  - **Cómo se hace:** con `BOTTOM_BAR_CLASS` (`src/ui/screens/metadata.ts`), que ya distingue los dos. Cuando Oak habla, con «Toca para seguir», se usa `OAK_PANEL_CLASS`, porque ahí el cuadro ya queda más arriba.
- **Todos los cuadros llevan el mismo marco retro:** diálogos, paneles, bocadillos, avisos y cualquier otro que se añada. En HTML se usa `RETRO_FRAME_CLASS` (`src/ui/components/metadata.ts`); no se crean bordes, colores ni esquinas distintos. Si el cuadro va dentro de un SVG, se copia ese aspecto: borde grueso gris claro `#66666d`, fondo crema `#fbf7e9`, línea interior beige `#d9d2ba` y esquinas casi rectas. Para cambiar el marco, se cambia ahí y vale para todos. **Única excepción:** el bocadillo pequeño que sale sobre la criatura (el de la manzana). Usa los mismos colores, pero con borde de 3 px y sin la línea beige, porque a ese tamaño el marco completo se ve demasiado grueso.
- **Todos los botones se hunden al pulsarlos.** Se encogen al 92 % en 75 ms y vuelven a su tamaño en 200 ms, para que el efecto se vea aunque el toque sea muy corto. Con «reducir movimiento» no se encogen. El efecto está en `RETRO_BUTTON_ENABLED_CLASS` (`src/ui/components/metadata.ts`): cualquier botón nuevo usa esa clase y no se inventa otro efecto. Para cambiarlo, se cambia ahí y vale para todos.
- Animaciones que respeten `prefers-reduced-motion`.
- Formato y lint con la configuración del repositorio (Prettier + oxlint, el linter que trae la plantilla de Vite). No discutas el formato: ejecuta el formateador.

## Tests

- Toda la lógica de `src/game/` lleva tests. **Primero el test, después el código.**
- Un fallo corregido lleva un test que lo reproduce.
- Antes de dar algo por terminado: lint, comprobación de tipos y tests en verde.

## Git y pull requests

- **Todo trabajo empieza en una issue de GitHub.** Antes de empezar: asígnatela y muévela a In progress en el tablero.
- Ramas con el número de la issue: `feat/12-contrato-de-tipos`, `fix/34-energia-negativa`, `docs/...`, `chore/...`, `refactor/...`.
- Commits en formato _Conventional Commits_, mensaje en español: `feat: añade la recarga de energía`.
- Todo entra por PR, con **1 revisión del otro programador** y el CI en verde.
- Los PR se fusionan con _merge commit_, que conserva todos los commits. Para ver un commit por PR: `git log --oneline --first-parent main`.
- PRs pequeños: una cosa por PR.
- En la descripción del PR: **qué cambia y por qué**. Si se ha tomado una decisión de diseño, explicarla.
- En la descripción del PR: `Closes #12`, para que la issue se cierre sola al fusionar.
- Después de cada merge: `git switch main` y `git pull` antes de crear la siguiente rama.

## Forma de trabajar de las IA

- **Cambios mínimos.** Si hay que corregir una línea, se corrige esa línea; no se reescribe el archivo.
- **Explica el porqué** de cada cambio que no sea obvio. El equipo quiere aprender, no solo copiar.
- No hagas cambios fuera de lo pedido. Si ves otro problema, menciónalo; no lo arregles sin preguntar.
- **Si creas, mueves o borras archivos, actualiza `PROJECT_STRUCTURE.md` en el mismo PR.**
- Si cambias una mecánica o un número del juego, actualiza el documento de diseño en el mismo PR.
- No digas que algo funciona sin haberlo comprobado (tests, build o ejecutándolo).

## Comandos

```
npm run dev           # servidor de desarrollo
npm run build         # build de producción
npm run lint          # lint (oxlint)
npm run typecheck     # comprobación de tipos
npm run test          # tests (Vitest)
npm run format        # formatear con Prettier
npm run format:check  # comprobar el formato (lo usa el CI)
```
