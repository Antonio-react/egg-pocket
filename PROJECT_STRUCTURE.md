# PROJECT_STRUCTURE.md

Mapa del proyecto: qué hay en cada sitio y para qué sirve.
**Léelo antes de explorar el código.** Si creas, mueves o borras archivos, actualízalo en el mismo PR.

Leyenda: ✅ existe · 🕐 planificado (todavía no existe)

## Raíz

| Ruta                                               | Estado | Para qué                                                                                                                                                          |
| -------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AGENTS.md`                                        | ✅     | Reglas comunes para IA y personas                                                                                                                                 |
| `CLAUDE.md`                                        | ✅     | Importa `AGENTS.md` (Claude Code lee este archivo)                                                                                                                |
| `PROJECT_STRUCTURE.md`                             | ✅     | Este mapa                                                                                                                                                         |
| `docs/diseno/`                                     | ✅     | Documentos de diseño. Fuente de verdad de las mecánicas                                                                                                           |
| `package.json`, `vite.config.ts`, `tsconfig*.json` | ✅     | Configuración del proyecto                                                                                                                                        |
| `playwright.config.ts`                             | ✅     | Los móviles en los que se prueban las pantallas (`npm run test:e2e`)                                                                                              |
| `e2e/`                                             | ✅     | Pruebas en la app imitada: intro, franja, actualización, sin conexión, hora, datos, energía, partida, pestañas, dibujos, capas, carga, adelantos. En `screens.ts` |
| `build/appVersion.ts`                              | ✅     | Calcula en el build el hash de versión del juego (excluye docs, tests, `src/dev/` y `Gallery.tsx`)                                                                |
| `build/serviceWorkerPlugin.ts`                     | ✅     | Plugin de build que genera `dist/sw.js` (IIFE) con la versión, el shell mínimo y los `/assets/*` vigentes del juego                                               |
| `index.html`                                       | ✅     | Punto de entrada de Vite. Enlaza el manifest, el icono del iPhone y el color de la barra                                                                          |
| `README.md`                                        | ✅     | Presentación del proyecto                                                                                                                                         |
| `package-lock.json`                                | ✅     | Versiones exactas de las dependencias (lo usa `npm ci`)                                                                                                           |
| `.gitignore`                                       | ✅     | Archivos que Git ignora (`node_modules`, `dist`, `.env`...)                                                                                                       |
| `.gitattributes`                                   | ✅     | Reglas de Git para los finales de línea                                                                                                                           |
| `.oxlintrc.json`                                   | ✅     | Configuración del linter (oxlint)                                                                                                                                 |
| `.prettierrc`                                      | ✅     | Configuración de Prettier                                                                                                                                         |
| `.prettierignore`                                  | ✅     | Archivos que Prettier no formatea                                                                                                                                 |
| `wrangler.jsonc`                                   | ✅     | Configuración de Cloudflare Workers (assets estáticos y previews por PR)                                                                                          |
| `.github/workflows/ci.yml`                         | ✅     | CI: formato, lint, tipos, tests, build y pantallas en cada PR y push a `main`                                                                                     |
| `public/`                                          | ✅     | Iconos de la PWA (`apple-touch-icon`, `icon-192`, `icon-512`, `icon-maskable-512`) y la pestaña (`favicon-96`)                                                    |
| `public/manifest.webmanifest`                      | ✅     | PWA: nombre, iconos, colores y cómo se abre al instalarla. `src/pwa.test.ts` lo comprueba junto con `index.html`                                                  |
| `public/_headers`                                  | ✅     | Cloudflare: `/assets/` inmutable; `/`, `/index.html`, `/sw.js` y `/manifest.webmanifest` con `no-cache`                                                           |

## `src/` — entrada de la aplicación

| Ruta            | Estado | Para qué                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `main.tsx`      | ✅     | Arranca React y monta `<App />`, o la galería (`?galeria`) o la página de pruebas (`?pruebas`), cada una con su partida. La galería y la página de pruebas solo se bajan al abrirlas. Tests en `main.test.tsx`                                                                                                                                                                                                                                                                                                |
| `App.tsx`       | ✅     | Componente raíz: abre la partida guardada y enseña la pantalla que toca. Adelanta en segundo plano las imágenes de las siguientes. Tests en `App.test.tsx`                                                                                                                                                                                                                                                                                                                                                    |
| `Gallery.tsx`   | ✅     | Galería provisional de sprites y componentes (`/?galeria`)                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `dev/`          | ✅     | Página de pruebas (`/?pruebas`, `TestPage.tsx`): el juego en un móvil con botones para empezar de cero, adelantar el tiempo (`timeTravel.ts`), verlo de día, de tarde o de noche a cualquier hora (`testClock.ts`), quitar la espera de Mimar y simular una actualización. Guarda su propia partida y versión, aparte de las del juego (`testGame.ts`). `skipIntro.ts`: con `/?sin-intro` se entra sin la intro. Tests en `timeTravel.test.ts`, `testClock.test.ts`, `testGame.test.ts` y `TestPage.test.tsx` |
| `vite-env.d.ts` | ✅     | Tipos de Vite y declaración de `__APP_VERSION__`                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `index.css`     | ✅     | Estilos globales e importación de Tailwind. `fonts.test.ts` comprueba que las fuentes se piden al abrir (`index.html`) y que nunca se ve otra letra mientras llegan                                                                                                                                                                                                                                                                                                                                           |
| `assets/`       | ✅     | Imágenes estáticas (`backgrounds/`: paisajes diurnos, lava y luna en WebP; `creatures/`: sprites WebP estilo anime; `icons/`: originales `1024×1024` del icono del juego — iPhone y Android `maskable`; `oak/`: profesor Oak; `intro/`: piezas del huevo y música de la intro) y fuentes locales (`fonts/`: `Press Start 2P` y `VT323`, OFL). `images.test.ts` comprueba que los dibujos son WebP y lo que pesan                                                                                              |

## `src/game/` — lógica del juego (TypeScript puro)

Sin React, sin navegador, sin Supabase. El tiempo llega como parámetro `now`.

| Ruta              | Estado    | Para qué                                                                  |
| ----------------- | --------- | ------------------------------------------------------------------------- |
| `types.ts`        | ✅        | Tipos compartidos: `Creature`, `Needs`, `Species`, `Stage`, `Mood`...     |
| `data/species.ts` | ✅        | Las 3 especies: estadísticas base, fases, línea evolutiva                 |
| `data/moves.ts`   | 🕐 Fase 2 | Movimientos: tipo, potencia, precisión, efecto                            |
| `egg.ts`          | ✅        | Eclosión del huevo y acción "Dar calor"                                   |
| `needs.ts`        | ✅        | Desgaste de necesidades, acciones de cuidado, ánimo compuesto             |
| `timeOfDay.ts`    | ✅        | Momento del día (día, tarde, noche) según época del año y hora local      |
| `moon.ts`         | ✅        | Cálculo de la fase real de la luna (ciclo sinódico de ~29,53 días)        |
| `visit.ts`        | ✅        | Regla de las 3 horas: si Oak saluda al volver                             |
| `playerName.ts`   | ✅        | Limpia y valida el nombre del jugador                                     |
| `greeting.ts`     | ✅        | Frases de Oak al volver, según la criatura o el huevo                     |
| `startScreen.ts`  | ✅        | Con qué pantalla se abre el juego y cuándo se apunta la visita            |
| `playerAction.ts` | ✅        | Acciones del jugador (nombre, huevo, saludo, calor, eclosión, cuidados)   |
| `eggChoice.ts`    | ✅        | Frases de Oak al elegir huevo                                             |
| `eggIntro.ts`     | ✅        | Frases de Oak al entregar el huevo                                        |
| `eggMessage.ts`   | ✅        | Frase de la pantalla del huevo: frío, fuego caliente o a punto de abrirse |
| `hatchIntro.ts`   | ✅        | Frases de Oak tras la eclosión, explicando cómo cuidarla                  |
| `sleep.ts`        | ✅        | Cuándo duerme y qué pasa al tocarla dormida                               |
| `creature.ts`     | ✅        | Crea la criatura dentro de su huevo y la saca al eclosionar               |
| `energy.ts`       | ✅        | Energía: gasto, recarga con el tiempo y lo que falta para la siguiente    |
| `clock.ts`        | ✅        | Corrige las horas guardadas que aún no han llegado                        |
| `xp.ts`           | ✅        | Experiencia, niveles, multiplicador de bienestar                          |
| `training.ts`     | ✅        | Barras de entrenamiento y extra que dan al subir de nivel                 |
| `stats.ts`        | 🕐 Fase 2 | Cálculo de estadísticas finales                                           |
| `evolution.ts`    | 🕐 Fase 2 | Evolución y aprendizaje de movimientos                                    |
| `rng.ts`          | ✅        | Generador aleatorio con semilla                                           |
| `battle/`         | 🕐 Fase 3 | Motor de combate determinista                                             |
| `*.test.ts`       | ✅        | Tests junto a cada archivo                                                |

## `src/storage/` — guardado

| Ruta                    | Estado    | Para qué                                                                        |
| ----------------------- | --------- | ------------------------------------------------------------------------------- |
| `SaveRepository.ts`     | ✅        | Interfaz: cargar, guardar y avisar si la partida cambia en otra pestaña         |
| `localRepository.ts`    | ✅        | Implementación con `localStorage`                                               |
| `browserStorage.ts`     | ✅        | `localStorage`, o uno que avisa si está bloqueado                               |
| `appVersion.ts`         | ✅        | Versión vista (aparte de la partida) y regla de cuándo mostrar la actualización |
| `supabaseRepository.ts` | 🕐 Fase 4 | Implementación con Supabase                                                     |

## `src/sw/` — service worker (jugar sin conexión)

| Archivo       | Estado | Para qué                                                                  |
| ------------- | ------ | ------------------------------------------------------------------------- |
| `strategy.ts` | ✅     | Qué se guarda y cuándo se abre la copia. Lógica pura, con tests           |
| `sw.ts`       | ✅     | Entrada del service worker                                                |
| `register.ts` | ✅     | Lo registra en producción y le pasa los dibujos ya adelantados. Con tests |

## `src/ui/` — interfaz

| Ruta           | Estado | Para qué                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| -------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `backgrounds/` | ✅     | Fondos por hábitat (`HabitatBackground`, `assets.ts`) fases lunares (`Moon`) y reflejo en el lago (`MoonReflection`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `creatures/`   | ✅     | Criaturas, huevos y fogata en estilo anime: `Creature`, `CharmanderSprite`, `SadTears` (lágrimas reutilizables para evoluciones por capas), `Egg`, `HatchAnimation` (eclosión), `EggshellBits` (trozos de cáscara anime medianos al nacer), `EatAnimation` (bayas Meloc, Caoca y Aranja con varios bocados y continuidad de suciedad), `BulbasaurVines` (dos látigos cepa de Bulbasaur/Ivysaur al comer), `CleanInteraction` (esponja y espuma), `PetInteraction` (caricias y corazones), `Campfire`, `MoodAccents`, `HungryBubble`, `assets.ts`, `metadata.ts`                                                                                                                                                                                                                       |
| `screens/`     | ✅     | Pantallas. `IntroScreen`: la intro al abrir el juego, con su música. `UpdateScreen`: aviso retro al abrir una versión nueva. `ErrorScreen`: el de error. `OakFlow` encadena las de Oak: `WelcomeScreen`, `ChooseEggScreen`, `EggIntroScreen` y `GreetingScreen`, con sus piezas `OakScene`, `PlayerNameForm` y `EggPicker`. `ScreenFrame` las ajusta a la ventana y al teclado del móvil. `focusWithoutScroll` evita que el iPhone desplace la página al tocar un campo de texto. `metadata.ts`: fondo y márgenes. `EggScreen`: el huevo con la fogata y «Dar calor». `HatchIntroScreen`: Oak vuelve con la criatura recién nacida. `HomeScreen`: la casa, con las barras y los botones de cuidar. `ScreenFade`: fundido a negro al cambiar de pantalla. Faltan: minijuegos y combate |
| `intro/`       | ✅     | La intro, dibujada por código en un lienzo: `drawIntro.ts` (la escena; los tiempos están en `TIMES`), `egg.ts` (forma del huevo y por dónde rueda), `math.ts` (cuentas) e `introMusic.ts` (la música: se baja al activarla y suena por donde va la intro)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `components/`  | ✅     | Piezas retro reutilizables: `NeedBar`, `StatusPanel`, `DialogueBox`, `DialogueSlot` (hueco con el alto de la frase más larga), `ActionButton`, `CareActionButton`, `CareActionBar`, `CarePromptBar`, `PixelIcon`, `PokeballSpinner`, `SegmentedProgressBar`, `metadata.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `preload.ts`   | ✅     | Qué imágenes se adelantan en segundo plano según el momento de la partida (sin criatura, con huevo o ya nacida). Tests en `preload.test.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

## `src/hooks/`

| Ruta                      | Estado | Para qué                                                                |
| ------------------------- | ------ | ----------------------------------------------------------------------- |
| `useSave.ts`              | ✅     | Carga la partida (al abrir o si cambia en otra pestaña) y la guarda     |
| `useNow.ts`               | ✅     | Hora actual que se refresca cada segundo para redibujar                 |
| `useTypewriter.ts`        | ✅     | Escribe un texto letra a letra                                          |
| `useThemeColor.ts`        | ✅     | Franja de la hora del color de lo que hay debajo (Android y iPhone app) |
| `useVisibleArea.ts`       | ✅     | Zona de la pantalla que no tapa el teclado del móvil                    |
| `prefersReducedMotion.ts` | ✅     | Dice si el móvil pide «reducir movimiento»                              |
| `useGame.ts`              | ✅     | Aplica las acciones del jugador con `src/game/` y las guarda            |

## `supabase/` — backend

| Ruta          | Estado    | Para qué                                  |
| ------------- | --------- | ----------------------------------------- |
| `migrations/` | 🕐 Fase 4 | Tablas y políticas RLS en SQL             |
| `functions/`  | 🕐 Fase 4 | Edge Functions que reutilizan `src/game/` |
