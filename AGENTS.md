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
4. **Sin decimales en los datos del juego.** Se usan enteros. Las barras de entrenamiento se guardan en cuartos (1 punto = 4 unidades) y el extra ya ganado, en unidades de 1/9900 de punto.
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
- **Pantalla nueva o cambiada: mira siempre la franja de arriba, en iPhone y en Android.** Con la app instalada, no está terminada hasta que:
  - **En iPhone,** ocupa toda la pantalla y el difuminado de la hora es del mismo color que su fondo.
  - **En Android,** la franja de la hora es del mismo color que su fondo. La de abajo se queda como está.
  - **Para que no se pase nunca:** el archivo va en `src/ui/screens/`, acaba en `Screen.tsx`, llama a `useThemeColor` y se añade a la lista de `e2e/screens.ts`. Dos pruebas lo miran en cada PR y, si una falla, no se puede fusionar:
    - `themeColor.test.tsx`: que cada pantalla ponga su color.
    - `npm run test:e2e`: abre todas las pantallas imitando dos iPhone y dos Android con la app instalada, y compara la franja con el fondo. También mira que ocupen toda la pantalla.
  - **Lo que no comprueban:** el difuminado de verdad. Se mira en un iPhone con la app instalada, antes de fusionar. Los detalles están en «Hueco libre abajo» y «Franja de la hora».
- **Hueco libre abajo, solo en iPhone.** Con la app instalada, todas las pantallas dejan un espacio vacío debajo del último botón o cuadro. Ahí solo se ve el fondo.
  - **Cuánto:** 50 px de alto, medidos desde la parte de abajo del último botón o cuadro hasta el final de la pantalla, abajo del todo. Los lados y la parte de arriba no cambian. Son los 16 px de siempre más los 34 que reserva el iPhone (`env(safe-area-inset-bottom)`). Así todos los botones y cuadros de abajo acaban a la misma altura.
  - **Por qué:** en el iPhone el juego llega hasta el final de la pantalla. Ahí están la raya del móvil, que tapa lo que haya debajo, y las esquinas redondeadas, que cortan los cuadros.
  - **Cuándo sí:** siempre que lo último de la pantalla sea un botón o un cuadro. Por ejemplo, la casa, los cuidados, el huevo, elegir huevo y poner el nombre. También en cualquier pantalla nueva.
  - **Cuándo no:**
    - **Pantallas de Oak con «Toca para seguir».** Ya tienen esa franja negra debajo del cuadro, así que el cuadro queda alto y las esquinas no lo cortan.
    - **Con el teclado abierto,** al poner el nombre. La raya queda debajo del teclado, así que bastan los 16 px (`NAME_PANEL_KEYBOARD_CLASS`). Al cerrarlo vuelven los 50. Estas dos son las únicas excepciones en iPhone.
    - **Android.** Ya tiene su propia franja negra debajo del juego y no lo necesita: se quedan los 16 px. Si se subiera, se sumarían los dos huecos y los botones quedarían demasiado altos.
    - **En el navegador, sin instalar,** y en los iPhone con botón de inicio. No reservan nada abajo: se quedan los 16 px.
  - **Cómo:** con `BOTTOM_BAR_CLASS` (`src/ui/screens/metadata.ts`) en la parte de abajo de la pantalla. Suma sola lo que reserva cada móvil, así que no hay que mirar si es iPhone o Android ni poner los 50 px a mano. En las de Oak con «Toca para seguir», `OAK_PANEL_CLASS`.
  - **Cómo se comprueba:** en iPhone, que no haya nada en esos 50 px; en Android, que los botones sigan a 16 px.
- **Franja de la hora: del color del fondo de cada pantalla.** Con la app instalada, iPhone y Android funcionan parecido: **ninguno coge el color del dibujo, se lo damos nosotros, y es el mismo para los dos.** Solo cambia de dónde lo lee cada uno y qué hace con él:

  |                    | iPhone                                             | Android                         |
  | ------------------ | -------------------------------------------------- | ------------------------------- |
  | **El juego llega** | Hasta arriba del todo, por debajo de la hora       | Hasta debajo de la hora         |
  | **Lee el color**   | Del fondo de la página (`body`, en `index.css`)    | De `theme-color` (`index.html`) |
  | **Qué hace**       | Difumina el dibujo y lo mezcla con ese color       | Pinta la franja lisa            |
  | **Si no coincide** | Sale una mancha: gris con el gris, blanca sin nada | Se nota el corte con el cielo   |
  - **Pantalla nueva:** llama a `useThemeColor(color)` (`src/hooks/useThemeColor.ts`) con el color de la parte de arriba de su fondo. Pone los dos sitios a la vez. Si no se llama, se queda el color de la pantalla anterior.
  - **Fondo nuevo o cambiado:** se ponen sus **tres colores de arriba (día, tarde y noche)** en `SKY_TOP_COLORS` (`src/ui/backgrounds/assets.ts`). Se miden en la pantalla, con el tono de la tarde y de la noche ya puesto; no cambian solos al cambiar el dibujo.
  - **En el iPhone, el difuminado no se puede quitar.** No se pone una sombra ni una capa propia detrás de la hora, porque se suma a la suya.
  - **Dónde acaba el difuminado:** en un iPhone 17 Pro Max, a **98 px** desde arriba del todo. La franja de la hora acaba antes, a 62 px. Entre medias todo se ve borroso, así que ahí solo va el fondo.
  - **Cuadros y textos de arriba:** empiezan justo donde acaba el difuminado, como el cuadro de la casa: `pt-[calc(0.75rem+env(safe-area-inset-top)*1.4)]`. No se ponen los 98 px a mano, porque `safe-area-inset-top` es lo que mide la franja de la hora en cada iPhone. En Android vale 0, así que se quedan en su sitio.
  - **Pendiente, antes de publicar el juego para más gente:** solo está medido en el 17 Pro Max. Hay que mirar en otros iPhone (con isla, con muesca y con botón de inicio) si el cuadro de la casa y la cabeza de Oak salen nítidos, y ajustar el cálculo si hace falta.
  - **El iPhone pone la hora negra o blanca** según lo claro que sea el color.
  - **Cómo se comprueba:** el color, con `npm run test:e2e`. El difuminado, en un iPhone de verdad con la app instalada: en la página de pruebas no sale y el Chrome del ordenador no lo imita.

- **Todos los cuadros llevan el mismo marco retro:** diálogos, paneles, bocadillos, avisos y cualquier otro que se añada. En HTML se usa `RETRO_FRAME_CLASS` (`src/ui/components/metadata.ts`); no se crean bordes, colores ni esquinas distintos. Si el cuadro va dentro de un SVG, se copia ese aspecto: borde grueso gris claro `#66666d`, fondo crema `#fbf7e9`, línea interior beige `#d9d2ba` y esquinas casi rectas. Para cambiar el marco, se cambia ahí y vale para todos. **Única excepción:** el bocadillo pequeño que sale sobre la criatura (el de la manzana). Usa los mismos colores, pero con borde de 3 px y sin la línea beige, porque a ese tamaño el marco completo se ve demasiado grueso.
- **Todos los botones se hunden al pulsarlos.** Se encogen al 92 % en 75 ms y vuelven a su tamaño en 200 ms, para que el efecto se vea aunque el toque sea muy corto. Con «reducir movimiento» no se encogen. El efecto está en `RETRO_BUTTON_ENABLED_CLASS` (`src/ui/components/metadata.ts`): cualquier botón nuevo usa esa clase y no se inventa otro efecto. Para cambiarlo, se cambia ahí y vale para todos.
- **Que el juego pese poco y cargue rápido, sin perder calidad ni nitidez.** Vale para todo lo que se añada: criaturas, paisajes, minijuegos, combates, vitrina y música.
  - **Manda cómo se ve.** Si al comprimir se nota algo, se deja con más peso. Una imagen puede pasar de su límite si en la comparación se ve que comprimirla más le quita calidad: se apunta en la lista de `src/images.test.ts` y se explica en la PR.
  - **Medidas: se calculan antes de hacer la imagen, para el móvil más exigente.** Se mira cuánto ocupa donde más grande se ve, en el móvil más ancho y más alto (440×1000 px), y se hace de 2 a 3 veces más grande (las de menos de 50 px, hasta 5). Así se ve nítida en todos, porque los demás solo la reducen.
    - Con menos se ve borrosa, y con más pesa y no se nota. Nada de 10 veces más, como las bayas de las tres crías: se ven a 42 px y están hechas a 384. Esas se quedan así, porque al reducirlas les cambiaba un poco el borde en el motor del iPhone.
    - Solo si sabemos que se va a usar más grande en otro sitio, se hace para ese tamaño.
  - **Imágenes:** en WebP y comprimidas una sola vez, desde el original. Volver a comprimir una ya comprimida le quita nitidez.
  - **Solo se baja lo que hace falta:** las imágenes de tu criatura y las de la pantalla siguiente (`preloadGameAssets`, en `src/ui/preload.ts`), nunca todas. El código de cada minijuego y el de los combates, al llegar a la pantalla donde se eligen. La música, solo si está activada.
  - **En la PR,** las imágenes nuevas se enseñan al lado de su original, ampliadas. Si son muchas, unas cuantas.
  - **Cómo se comprueba:** `npm run test` mira el peso, y `npm run test:e2e`, el tamaño de cada dibujo en el móvil más exigente y lo que se baja al abrir.
- **Criatura nueva o redibujada: se compara antes de abrir la PR.** Se miran sus dibujos ampliados y se arregla lo que no cuadre, para no rehacerlos después de la revisión.
  - **Los seis fallos que más se repiten.** Se copian en la PR y se marcan uno a uno:
    - [ ] **El barro lleva piel o contorno** (#166, #168). Se limpia siempre con el programa de la revisión de la #168.
    - [ ] **Hay motas, rayas o bordes claros** (#133, #166, #168). Se mira cada dibujo sobre un fondo de color fuerte.
    - [ ] **La cara no tapa lo que hay debajo** (#166, #168). Se monta cada cara sobre cada cuerpo con el que sale.
    - [ ] **Un recorte parte una pieza,** como las garras o los látigos (#133, #166). Se para la animación y se mira cada fotograma.
    - [ ] **Una postura no coincide con las demás** (#133, #168). Todas salen del dibujo de pie: las partes que no cambian se copian de él, no se dibujan de cero.
    - [ ] **Un arreglo deja otro fallo** (#166, #168). Se rehace la pieza entera, en vez de poner un parche encima, y se vuelven a mirar los otros cinco.
  - **Primero, el dibujo de pie.** Se compara con el oficial y se da por bueno antes de hacer las demás posturas y las capas, que salen de él. Así un fallo se arregla una vez y no en todas.
  - **Con el dibujo oficial:** forma y mirada de los ojos, uñas de manos y pies, orejas, cola, líneas de la barriga y del caparazón, y colores. El estilo es el nuestro, pero tiene que tener los mismos rasgos.
  - **Entre sus posturas:** de pie, comiendo, triste y dormida es la misma criatura. No cambian las uñas, la cola, las líneas ni los colores. Solo cambian la postura y la expresión.
  - **Con las de su misma fase:** tienen el mismo aire. Por ejemplo, las evoluciones tienen la mirada más seria que las crías.
  - **Capas:** cada una lleva solo lo suyo. La del barro, solo barro, sin trozos de piel ni de contorno. Se mira cada estado montado, también sucio y comiendo, y en movimiento.
  - **Píxel a píxel:** se amplía cada dibujo al menos 4 veces, sin suavizar, y se recorre entero, sobre todo los bordes y las uniones entre capas. No puede haber motas, rayas, contornos dobles, bordes dentados ni restos de otro color. Lo que no cambia entre dos posturas, como las patas y la cola de pie y comiendo, tiene que coincidir.
  - **Fotograma a fotograma:** se para cada animación (comer, limpiar, mimar, dormir, llorar y los cambios de un estado a otro) y se mira cada fotograma ampliado, al lado de sus otras posturas y del oficial. Ningún detalle puede cambiar, partirse, moverse de sitio ni desaparecer de golpe.
  - **En su sitio:** se mira también sobre un fondo liso de un color fuerte, donde se ven los restos blancos o transparentes, y en la casa, a su tamaño real, de día, de tarde y de noche, en iPhone y en Android.
  - **Mismo tamaño en todas las posturas:** se miden la cabeza y el cuerpo, no se calcula a ojo. Al cambiar de postura, la criatura no puede crecer, encoger ni dar un salto.
  - **Al arreglar un fallo,** se busca también en las demás posturas y capas, y se vuelve a mirar el dibujo entero: un arreglo puede dejar restos o cortes nuevos. Se arregla en el original y se comprime una sola vez.
  - **Las demás criaturas no cambian.** Si se toca algo que comparten, como la animación de comer, se comprueba que las otras siguen igual.
  - **Si algo se cambia a propósito,** se dice en la PR y por qué.
  - **En la PR,** una foto con el oficial y todas las posturas juntas, y una lista de lo que se ha mirado y lo que no.
  - **Cómo se comprueba:** `npm run test:e2e` (`e2e/creatureLayers.e2e.ts`) falla si falta una capa, si un cuerpo o una cara tienen motas, si un cuerpo tiene el borde claro, si el barro lleva piel o se sale, o si la criatura da un salto al cambiar de postura. Las criaturas nuevas entran solas por el nombre de sus archivos. **Lo demás no lo ve ningún test y hay que mirarlo:** la mirada, las líneas de más, los restos pequeños, que la cara tape bien lo de debajo y las animaciones.
  - **Ejemplo:** el primer Wartortle tenía en triste la cola y la barriga de Squirtle, y los ojos demasiado redondos (#168).
- **Todo está listo antes de que se vea.** Vale para todo el juego: pantallas, cuidados, evoluciones, minijuegos, combates y vitrina. Nada puede salir tarde, a trozos o con un color raro en medio.
  - **Se calcula antes de programarlo:** qué dibujos, letras y código hacen falta, desde qué pantalla se llega y cuánto tiempo hay para bajarlos. Se explica en la PR.
  - **Se pide en la pantalla de antes, de fondo,** en el orden en que se va a ver. La intro, los textos de Oak y las animaciones son buenos ratos para adelantar lo siguiente. Los dibujos se añaden a `preloadGameAssets` (`src/ui/preload.ts`).
  - **Solo lo siguiente, no todo el juego.** Adelantar de más gasta datos y retrasa lo que sí hace falta.
  - **Si no se puede** (la música, que solo se baja al activarla, o un internet muy lento), que no se note: se ve el color de fondo de esa pantalla y lo demás aparece con un fundido, nunca en blanco ni con otra letra.
  - **Al abrir el juego** todo es del azul de la intro (`INTRO_SKY_COLOR`) hasta que se pinta la primera pantalla. Está en `index.html` y en el manifest.
  - **Cómo se comprueba:** `e2e/preload.e2e.ts` falla si un dibujo sale antes de estar bajado, y dice cuál. Las pantallas de `e2e/screens.ts` entran solas; lo que pase al tocar algo (un cuidado, un minijuego) se añade a mano. No mira el código que se baja aparte ni un internet lento de verdad.
- Animaciones que respeten `prefers-reduced-motion`.
- Formato y lint con la configuración del repositorio (Prettier + oxlint, el linter que trae la plantilla de Vite). No discutas el formato: ejecuta el formateador.

## Tests

- Toda la lógica de `src/game/` lleva tests. **Primero el test, después el código.**
- Un fallo corregido lleva un test que lo reproduce.
- Antes de dar algo por terminado: lint, comprobación de tipos y tests en verde. Si cambia alguna pantalla, también `npm run test:e2e`.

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
- **Arreglar una cosa no puede estropear otra.** En cada cambio que se vea en pantalla:
  - **Antes de tocar algo compartido** (una clase de `metadata.ts`, un componente, `index.css`), busca qué pantallas lo usan y dilo. Si el cambio es solo para una, no toques lo compartido.
  - **Antes de subirlo, compara todas las pantallas con `main`,** en Android y con las medidas de un iPhone con la app instalada: colores, alturas, márgenes y posición de los dibujos. Lo que no tenía que cambiar sale idéntico; si no, no se sube.
  - **Di qué has comprobado y qué no.** El Chrome del ordenador no imita la franja de la hora ni el teclado del iPhone: eso se prueba en el móvil **antes de fusionar**, no después.
- **Lo que se use más de 1 vez, se hace reutilizable.** Vale para el código, los dibujos, las animaciones y los textos: una sola pieza que sirva para todos, en vez de copiarla.
  - **Solo si es posible y queda bien.** Si se nota el montaje o complica más de lo que ahorra, se hace aparte. Manda cómo se ve.
  - **Se propone antes de empezar,** no cuando ya está hecho: qué se puede reutilizar, cuánto trabajo ahorra y qué pegas tiene. Decide el equipo.
  - **Lo que ya está hecho no se rehace** solo por esto, sin preguntar.
  - **Ejemplo:** las lágrimas y el bocadillo del hambre sirven para todas las criaturas. El barro se hace a medida, porque así queda mejor (#25).
- **Lo que se ve en pantalla se enseña con fotos, no solo con texto.** Vale para las PR, las revisiones y las respuestas en GitHub.
  - **Si se pide un cambio,** la foto lleva marcado el fallo y, si es pequeño, esa zona ampliada.
  - **Si se arregla algo,** el antes y el después, juntos.
  - **Se mira cada foto antes de publicarla,** para comprobar que se ve lo que se dice.
  - **Dónde se suben:** si no se pueden adjuntar, a la rama `imagenes`, que solo guarda fotos y no se fusiona nunca. Ahí se añaden, no se borran.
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
npm run test:e2e      # todas las pantallas en iPhone y Android imitados (Playwright)
npm run format        # formatear con Prettier
npm run format:check  # comprobar el formato (lo usa el CI)
```

La primera vez, antes de `npm run test:e2e`, se bajan los navegadores de prueba: `npx playwright install --only-shell chromium webkit`. Si no se pueden bajar (pasa en la nube), esa prueba la pasa el CI al subir los cambios.
