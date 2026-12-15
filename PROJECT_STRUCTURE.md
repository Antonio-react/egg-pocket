# PROJECT_STRUCTURE.md

Mapa del proyecto: qué hay en cada sitio y para qué sirve.
**Léelo antes de explorar el código.** Si creas, mueves o borras archivos, actualízalo en el mismo PR.

Leyenda: ✅ existe · 🕐 planificado (todavía no existe)

## Raíz

| Ruta                                               | Estado    | Para qué                                                                 |
| -------------------------------------------------- | --------- | ------------------------------------------------------------------------ |
| `AGENTS.md`                                        | ✅        | Reglas comunes para IA y personas                                        |
| `CLAUDE.md`                                        | ✅        | Importa `AGENTS.md` (Claude Code lee este archivo)                       |
| `PROJECT_STRUCTURE.md`                             | ✅        | Este mapa                                                                |
| `docs/diseno/`                                     | ✅        | Documentos de diseño. Fuente de verdad de las mecánicas                  |
| `package.json`, `vite.config.ts`, `tsconfig*.json` | ✅        | Configuración del proyecto                                               |
| `index.html`                                       | ✅        | Punto de entrada de Vite                                                 |
| `README.md`                                        | ✅        | Presentación del proyecto                                                |
| `package-lock.json`                                | ✅        | Versiones exactas de las dependencias (lo usa `npm ci`)                  |
| `.gitignore`                                       | ✅        | Archivos que Git ignora (`node_modules`, `dist`, `.env`...)              |
| `.gitattributes`                                   | ✅        | Reglas de Git para los finales de línea                                  |
| `.oxlintrc.json`                                   | ✅        | Configuración del linter (oxlint)                                        |
| `.prettierrc`                                      | ✅        | Configuración de Prettier                                                |
| `.prettierignore`                                  | ✅        | Archivos que Prettier no formatea                                        |
| `wrangler.jsonc`                                   | ✅        | Configuración de Cloudflare Workers (assets estáticos y previews por PR) |
| `.github/workflows/ci.yml`                         | ✅        | CI: formato, lint, tipos y build en cada PR y push a `main`              |
| `public/`                                          | 🕐 Fase 1 | Iconos y manifest de la PWA (tarea 1.10)                                 |

## `src/` — entrada de la aplicación

| Ruta        | Estado | Para qué                                                                                                                   |
| ----------- | ------ | -------------------------------------------------------------------------------------------------------------------------- |
| `main.tsx`  | ✅     | Arranca React y monta `<App />`                                                                                            |
| `App.tsx`   | ✅     | Componente raíz (galería provisional de sprites y componentes; sustituir en tareas 1.8 y 1.9)                              |
| `index.css` | ✅     | Estilos globales e importación de Tailwind                                                                                 |
| `assets/`   | ✅     | Imágenes estáticas (`creatures/`: sprites WebP estilo anime) y fuentes locales (`fonts/`: `Press Start 2P` y `VT323`, OFL) |

## `src/game/` — lógica del juego (TypeScript puro)

Sin React, sin navegador, sin Supabase. El tiempo llega como parámetro `now`.

| Ruta              | Estado    | Para qué                                                              |
| ----------------- | --------- | --------------------------------------------------------------------- |
| `types.ts`        | ✅        | Tipos compartidos: `Creature`, `Needs`, `Species`, `Stage`, `Mood`... |
| `data/species.ts` | ✅        | Las 3 especies: estadísticas base, fases, línea evolutiva             |
| `data/moves.ts`   | 🕐 Fase 2 | Movimientos: tipo, potencia, precisión, efecto                        |
| `egg.ts`          | ✅        | Eclosión del huevo y acción "Dar calor"                               |
| `needs.ts`        | ✅        | Desgaste de necesidades, acciones de cuidado, ánimo                   |
| `visit.ts`        | ✅        | Regla de las 3 horas: si Oak saluda al volver                         |
| `playerName.ts`   | ✅        | Limpia y valida el nombre del jugador                                 |
| `greeting.ts`     | ✅        | Frases de Oak al volver, según la criatura o el huevo                 |
| `energy.ts`       | 🕐 Fase 2 | Energía y su recarga                                                  |
| `xp.ts`           | 🕐 Fase 2 | Experiencia, niveles, multiplicador de bienestar                      |
| `training.ts`     | 🕐 Fase 2 | Puntos de entrenamiento (en cuartos) y tope blando                    |
| `stats.ts`        | 🕐 Fase 2 | Cálculo de estadísticas finales                                       |
| `evolution.ts`    | 🕐 Fase 2 | Evolución y aprendizaje de movimientos                                |
| `rng.ts`          | 🕐 Fase 3 | Generador aleatorio con semilla                                       |
| `battle/`         | 🕐 Fase 3 | Motor de combate determinista                                         |
| `*.test.ts`       | ✅        | Tests junto a cada archivo                                            |

## `src/storage/` — guardado

| Ruta                    | Estado    | Para qué                           |
| ----------------------- | --------- | ---------------------------------- |
| `SaveRepository.ts`     | ✅        | Interfaz: cargar y guardar partida |
| `localRepository.ts`    | ✅        | Implementación con `localStorage`  |
| `supabaseRepository.ts` | 🕐 Fase 4 | Implementación con Supabase        |

## `src/ui/` — interfaz

| Ruta          | Estado    | Para qué                                                                                                                                             |
| ------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `creatures/`  | ✅        | Criaturas, huevos y fogata en estilo anime: `Creature`, `Egg`, `Campfire`, `MoodAccents`, `assets.ts`, `metadata.ts`                                 |
| `screens/`    | 🕐 Fase 1 | Pantallas: elegir inicial, huevo, casa, minijuegos, combate                                                                                          |
| `components/` | ✅        | Piezas retro reutilizables: `NeedBar`, `StatusPanel`, `DialogueBox`, `ActionButton`, `CareActionButton`, `CareActionBar`, `PixelIcon`, `metadata.ts` |

## `src/hooks/`

| Ruta         | Estado    | Para qué                                       |
| ------------ | --------- | ---------------------------------------------- |
| `useGame.ts` | 🕐 Fase 1 | Conecta `src/game/` y `src/storage/` con React |

## `supabase/` — backend

| Ruta          | Estado    | Para qué                                  |
| ------------- | --------- | ----------------------------------------- |
| `migrations/` | 🕐 Fase 4 | Tablas y políticas RLS en SQL             |
| `functions/`  | 🕐 Fase 4 | Edge Functions que reutilizan `src/game/` |
