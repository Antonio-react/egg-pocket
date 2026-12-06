# PROJECT_STRUCTURE.md

Mapa del proyecto: qué hay en cada sitio y para qué sirve.
**Léelo antes de explorar el código.** Si creas, mueves o borras archivos, actualízalo en el mismo PR.

Leyenda: ✅ existe · 🕐 planificado (todavía no existe)

## Raíz

| Ruta                                               | Estado    | Para qué                                                |
| -------------------------------------------------- | --------- | ------------------------------------------------------- |
| `AGENTS.md`                                        | ✅        | Reglas comunes para IA y personas                       |
| `CLAUDE.md`                                        | ✅        | Importa `AGENTS.md` (Claude Code lee este archivo)      |
| `PROJECT_STRUCTURE.md`                             | ✅        | Este mapa                                               |
| `docs/diseno/`                                     | ✅        | Documentos de diseño. Fuente de verdad de las mecánicas |
| `package.json`, `vite.config.ts`, `tsconfig*.json` | 🕐 Fase 0 | Configuración del proyecto                              |
| `.github/workflows/`                               | 🕐 Fase 0 | CI: lint, tipos y tests en cada PR                      |
| `public/`                                          | 🕐 Fase 0 | Iconos y manifest de la PWA                             |

## `src/game/` — lógica del juego (TypeScript puro)

Sin React, sin navegador, sin Supabase. El tiempo llega como parámetro `now`.

| Ruta              | Estado    | Para qué                                                              |
| ----------------- | --------- | --------------------------------------------------------------------- |
| `types.ts`        | 🕐 Fase 1 | Tipos compartidos: `Creature`, `Needs`, `Species`, `Stage`, `Mood`... |
| `data/species.ts` | 🕐 Fase 1 | Las 3 especies: estadísticas base, fases, línea evolutiva             |
| `data/moves.ts`   | 🕐 Fase 2 | Movimientos: tipo, potencia, precisión, efecto                        |
| `egg.ts`          | 🕐 Fase 1 | Eclosión del huevo y acción "Dar calor"                               |
| `needs.ts`        | 🕐 Fase 1 | Desgaste de necesidades, acciones de cuidado, ánimo                   |
| `energy.ts`       | 🕐 Fase 2 | Energía y su recarga                                                  |
| `xp.ts`           | 🕐 Fase 2 | Experiencia, niveles, multiplicador de bienestar                      |
| `training.ts`     | 🕐 Fase 2 | Puntos de entrenamiento (en cuartos) y tope blando                    |
| `stats.ts`        | 🕐 Fase 2 | Cálculo de estadísticas finales                                       |
| `evolution.ts`    | 🕐 Fase 2 | Evolución y aprendizaje de movimientos                                |
| `rng.ts`          | 🕐 Fase 3 | Generador aleatorio con semilla                                       |
| `battle/`         | 🕐 Fase 3 | Motor de combate determinista                                         |
| `*.test.ts`       | 🕐        | Tests junto a cada archivo                                            |

## `src/storage/` — guardado

| Ruta                    | Estado    | Para qué                           |
| ----------------------- | --------- | ---------------------------------- |
| `SaveRepository.ts`     | 🕐 Fase 1 | Interfaz: cargar y guardar partida |
| `localRepository.ts`    | 🕐 Fase 1 | Implementación con `localStorage`  |
| `supabaseRepository.ts` | 🕐 Fase 4 | Implementación con Supabase        |

## `src/ui/` — interfaz

| Ruta          | Estado    | Para qué                                                    |
| ------------- | --------- | ----------------------------------------------------------- |
| `creatures/`  | 🕐 Fase 1 | Criaturas en SVG: `<Creature species stage mood />`         |
| `screens/`    | 🕐 Fase 1 | Pantallas: elegir inicial, huevo, casa, minijuegos, combate |
| `components/` | 🕐 Fase 1 | Piezas reutilizables: barras de necesidad, botones          |

## `src/hooks/`

| Ruta         | Estado    | Para qué                                       |
| ------------ | --------- | ---------------------------------------------- |
| `useGame.ts` | 🕐 Fase 1 | Conecta `src/game/` y `src/storage/` con React |

## `supabase/` — backend

| Ruta          | Estado    | Para qué                                  |
| ------------- | --------- | ----------------------------------------- |
| `migrations/` | 🕐 Fase 4 | Tablas y políticas RLS en SQL             |
| `functions/`  | 🕐 Fase 4 | Edge Functions que reutilizan `src/game/` |
