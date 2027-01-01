# Documento de diseño — EggPocket (nombre temporal)

> Estado: **borrador para revisión**. Nada se construye hasta su aprobación.
> Lo marcado como **[Propuesta]** lo ha decidido Claude y se puede cambiar.

---

## 1. Qué es y por qué

Juego de mascota virtual para el móvil, con criaturas, que mezcla los cuidados de una mascota virtual con la progresión de un juego de rol: niveles, evoluciones, movimientos y combates.

**Para quién:** el autor y su grupo de amigos. Secundariamente, pieza de portafolio.

**Equipo:** dos programadores (el autor y un amigo). Los dos escriben código y prueban.

**Éxito:**

- Los amigos lo abren a diario para cuidar a su criatura.
- Los combates entre amigos están igualados porque todos progresan a un ritmo parecido.
- El código está limpio y probado, y se puede enseñar en un portafolio.

## 2. Objetivos, no objetivos y anti-objetivos

**Objetivos**

- Elegir 1 de 3 criaturas iniciales (planta, fuego, agua) y cuidar su huevo hasta que eclosione.
- Cuidar a la criatura: comer, limpiar, jugar.
- Entrenar con minijuegos y combates para subir de nivel, aprender movimientos y evolucionar.
- Combatir contra amigos: primero de forma asíncrona, después en tiempo real.

**No objetivos (por ahora)**

- Colección grande de criaturas: se empieza con **una** y se consiguen algunas más jugando (5.17).
- Publicar en Google Play o App Store: se distribuye como PWA mediante una URL.
- Combates en tiempo real y notificaciones push antes de la Fase 5.

**Anti-objetivos (aunque funcione, sería un fracaso)**

- Que la criatura muera o se pierda el progreso por descuidarla.
- Que quien más horas juega se dispare de nivel y desequilibre los combates.
- Que un jugador pueda hacer trampas modificando datos desde el navegador (a partir de la Fase 4).

## 3. Restricciones

- **Stack:** React + TypeScript + Tailwind CSS, con Vite.
- **Plataforma:** PWA para móvil, diseñada primero para pantallas pequeñas (_mobile-first_).
- **Backend (Fase 4+):** Supabase (PostgreSQL, Auth, Row Level Security, Edge Functions, Realtime).
- **Coste:** plan gratuito. Ojo: los proyectos gratuitos de Supabase se pausan si no tienen actividad durante unos días; revisar las condiciones actuales.
- **Arte:** ninguno de los dos dibuja, así que las criaturas, los huevos y la fogata se generan como sprites WebP con fondo transparente en estilo anime (guardados en `src/assets/creatures/`) y se animan con CSS.
- **iPhone:** las notificaciones web solo funcionan con la PWA instalada en la pantalla de inicio.

## 4. Enfoques considerados

| Enfoque                                             | Ventajas                                                                                     | Inconvenientes                                                                  |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| **A. Primero en local y luego Supabase** ✅ elegido | Juego jugable enseguida; aprendizaje por partes; lógica en funciones puras fáciles de probar | Hay que pasar las partidas locales a la nube (7.3)                              |
| B. Supabase desde el primer día                     | Sin migración; multijugador antes                                                            | Mucha configuración antes de ver nada; aprender React, juego y backend a la vez |

**Por qué la A:** el mayor riesgo del proyecto es que no sea divertido, no la base de datos. La lógica se escribe una vez como TypeScript puro y luego se reutiliza en el servidor.

## 5. Mecánicas del juego

### 5.1 Criaturas iniciales

Nombres definitivos mientras solo juguemos los dos.

| Tipo   | Especie    | Línea evolutiva (nv. 1 / 16 / 36 / 70)                 | Concepto                                                                             |
| ------ | ---------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| Planta | Bulbasaur  | Bulbasaur → Ivysaur → Venusaur → Mega-Venusaur         | Criatura cuadrúpeda verde azulada con un bulbo vegetal en el lomo que crece con ella |
| Fuego  | Charmander | Charmander → Charmeleon → Charizard → Mega-Charizard X | Pequeño lagarto bípedo naranja con una llama viva ardiendo en la punta de la cola    |
| Agua   | Squirtle   | Squirtle → Wartortle → Blastoise → Mega-Blastoise      | Pequeña tortuga azul bípeda con caparazón marrón resistente y cola en espiral        |

**Estadísticas base (#36):** las de los juegos. Allí el ataque y la defensa se separan en normal y especial; aquí es la media de los dos.

| Especie          | Fase    | PS  | Ataque | Defensa | Velocidad |
| ---------------- | ------- | --- | ------ | ------- | --------- |
| Bulbasaur        | Bebé    | 45  | 57     | 57      | 45        |
| Charmander       | Bebé    | 39  | 56     | 47      | 65        |
| Squirtle         | Bebé    | 44  | 49     | 65      | 43        |
| Ivysaur          | Juvenil | 60  | 71     | 72      | 60        |
| Charmeleon       | Juvenil | 58  | 72     | 62      | 80        |
| Wartortle        | Juvenil | 59  | 64     | 80      | 58        |
| Venusaur         | Adulta  | 80  | 91     | 92      | 80        |
| Charizard        | Adulta  | 78  | 97     | 82      | 100       |
| Blastoise        | Adulta  | 79  | 84     | 103     | 78        |
| Mega-Venusaur    | Mega    | 80  | 111    | 122     | 80        |
| Mega-Charizard X | Mega    | 78  | 130    | 98      | 100       |
| Mega-Blastoise   | Mega    | 79  | 119    | 118     | 78        |

**Cuánto vale cada estadística en un nivel [Propuesta]:** lo que diga la fórmula de los juegos, sin decimales y **siempre con la base de la fase bebé**. Da el **valor total** en ese nivel, sin contar lo entrenado (5.7) ni las evoluciones (5.5). Lo que sube al pasar de nivel es la diferencia con el nivel anterior.

- PS: `2 × base × nivel / 100 + nivel + 10`.
- Las demás: `2 × base × nivel / 100 + 5`.

> **Por qué las de los juegos:** con las anteriores, en las simulaciones, el de fuego perdía incluso cuando tenía ventaja de tipo. `src/game/data/species.ts` todavía tiene las antiguas: se cambian en la #20.

- Cada una tiene **4 fases**: bebé, juvenil, adulta y mega. La mega es para siempre.
- **La mega de Charizard es la X,** la negra con llamas azules, porque es la que más cambia. Como no habrá otra, en el juego se llama solo «Mega-Charizard».
- **Un solo tipo por criatura,** el de su familia, también al evolucionar.
- **Triángulo de tipos:** planta > agua > fuego > planta. Cuenta el **tipo del ataque**, no el de quien lo usa.
  - Si el rival es débil a ese tipo de ataque, ×1,5.
  - Si lo resiste, ×0,67.
  - Si el ataque es del mismo tipo que quien lo usa, otro ×1,5. Con las dos cosas a la vez, ×2,25: por ejemplo, Charmander con un ataque de fuego contra Bulbasaur.

### 5.2 Huevo

- Al elegir una criatura se recibe su huevo.
- Eclosiona **1 hora** después. A la hora exacta ya cuenta como eclosionado.
- La acción **"Dar calor"** adelanta 5 minutos. Se puede usar una vez cada 10 minutos, contados desde el último uso.
- **El premio se gana mientras arde el fuego [Propuesta]:** al pulsar, la cuenta no salta. Durante los 10 minutos de fuego baja 1,5 veces más deprisa, así que al apagarse ha restado 15 minutos (los 10 que han pasado y los 5 de premio). Después vuelve a la velocidad normal. Si el huevo nace antes de que se apague el fuego, el premio también cuenta a esa velocidad: con 12 minutos por delante nace a los 8, y con 6, a los 4.
- Si se intenta antes de que pasen esos 10 minutos, no ocurre nada y el huevo queda igual.
- Cuando pasan exactamente 10 minutos, ya se puede volver a usar.
- Un huevo que ya ha eclosionado no se puede calentar.
- **Interfaz:** mientras no se pueda dar calor, el botón aparece desactivado y muestra lo que falta. Si se toca, un texto lo explica durante 4 segundos ("El fuego sigue caliente. Espera a que se apague para encenderlo") [Propuesta]. Una vez eclosionado el huevo, el botón desaparece.
- **Pantalla del huevo [Propuesta]:** con el fuego apagado sale «El huevo está frío. ¡Dale calor para que nazca antes!». Debajo del cuadro se lee «Nacerá en 60:00», un cronómetro con minutos y segundos. Los números cambian según el fuego y lo que falta: el color dice si hay fuego (la cuenta va más deprisa) y el latido, que falta poco. Cuanto menos falta, más «se calienta» el color. Con más de 15 minutos: gris sin fuego; con fuego pasan despacio (cada 2,4 s) de amarillo a naranja rojizo y vuelven. En los últimos 15 minutos: naranja fijo sin fuego; con fuego, de naranja a rojizo, sin pasar por el amarillo. En los últimos 5 minutos laten (naranja sin fuego, rojizo fijo con fuego), cada vez más deprisa: un latido cada 1,6 s con 5 minutos, 1,4 s con 4, 1,2 s con 3, 1 s con 2 y 0,8 s en el último minuto; crecen un 8 %, y un 16 % en el último minuto para que se note que está a punto. Con «reducir movimiento», solo color: sin cambios ni latido. El botón muestra lo que falta para poder volver a dar calor. Cuando llega la hora, el huevo tiembla con destellos, el botón y la cuenta desaparecen y abajo del todo sale «¡Algo se mueve dentro! Tócalo.»: la eclosión empieza al tocarlo, para que nadie se la pierda. El huevo y el paisaje no se mueven nunca: el cuadro de texto, la cuenta y el botón guardan su hueco aunque no se vean, y ese hueco se rellena con más suelo.
- **Diseño y fogata:** cada especie tiene un huevo distinto en estilo anime (`bulbasaur`, `charmander`, `squirtle`). La escena del huevo transcurre **siempre de noche** sobre el paisaje de su especie para que luzca la fogata. Debajo del huevo aparece la fogata con el fuego encendido durante los 10 minutos de espera y apagada cuando ya se puede dar calor. Al dar calor, la llama nace de los troncos con una capa por detrás del huevo y otra por delante lamiendo su base; la fogata es más ancha que el huevo, que flota encima; el huevo se ve más apagado por arriba y más claro y cálido por abajo donde le da la luz del fuego.
- **Eclosión [Propuesta]:** al llegar la hora el fuego se apaga, aunque le quedaran minutos, para que la criatura no se queme al nacer. Al tocar el huevo empieza la animación (unos 6 segundos, con CSS y los dibujos que ya hay, como la serie): el huevo brilla cada vez más, tiembla y se raja, sin rayos de luz, mientras la fogata se desvanece poco a poco; un destello lo vuelve blanco; esa luz toma la silueta de la criatura a la altura del huevo y cae al suelo; recupera sus colores, sonríe y da un saltito. El texto dice «¡El huevo está eclosionando!» desde que se toca el huevo y «¡Squirtle ha salido del cascarón!» (con el nombre de cada criatura) cuando toca el suelo. Con «reducir movimiento», el huevo solo se funde en la criatura en 1 segundo. La criatura nace al terminar la animación: si se cierra el juego a medias, al volver sigue el huevo esperando.
- Nada malo le pasa al huevo si no se le hace caso.

### 5.3 Necesidades (tiempo real)

Tres necesidades de 0 a 100 que **bajan con el tiempo real, aunque la app esté cerrada**.

| Necesidad | Baja por hora [Propuesta] | Se recupera con                                                                                        |
| --------- | ------------------------- | ------------------------------------------------------------------------------------------------------ |
| Saciedad  | 6                         | **Comer:** +30 con una baya normal; menos al crecer (5.16)                                             |
| Higiene   | 4                         | **Limpiar:** vuelve a 100                                                                              |
| Felicidad | 3                         | **Mimar:** +24, gratis, una vez cada 30 min · **Minijuegos y combates:** +15 cada uno, ganes o pierdas |

> **Por qué existe "Mimar":** los cuidados no deben depender de la energía. Si la felicidad solo subiera con minijuegos, mantenerla (baja 60 al día, contando la noche a la mitad) costaría unos 4 de los 12 puntos de energía que se recargan al día, y esa energía también hace falta para combatir.

> **Por qué 3 por hora y no 5 (issue #86):** con 5 por hora bajaba 120 al día y hacían falta 5 mimos diarios solo para mantenerla; entrando 3 veces al día estaba triste el 95 % del tiempo. Con 3 por hora (72 al día sin contar la noche a la mitad, 60 contándola) se mantiene con 3 mimos o con 4 entrenos al día, y con 2 visitas sigue acabando triste, así que cuidarla sigue costando.

**Al jugar también bajan la higiene y la saciedad (#60),** además de lo que bajan con el tiempo:

| Partida           | Higiene      | Qué cuenta                    | Saciedad |
| ----------------- | ------------ | ----------------------------- | -------- |
| Minijuego         | De −10 a −20 | La puntuación                 | −3       |
| Ganar un combate  | De −10 a −15 | Los PS que te quedan          | −3       |
| Perder un combate | De −15 a −20 | Los PS que le quitas al rival | −3       |

- **Cuanto mejor se juega, menos se ensucia.** La saciedad baja siempre lo mismo: la comida es limitada (5.16) y no se castiga a quien juega peor.
- **Limpiarla no sube la felicidad.** Es gratis y sin espera, así que se repetiría para subirla y mimar perdería sentido.
- Los números se ajustan al probarlos todos juntos (#28), también lo que suben comer y mimar, para que no se descompensen. Se mira cada cuántas partidas toca limpiar: si sale demasiado a menudo, se ensucia menos.

**Técnica:** no se usan temporizadores. Se guardan los valores y una marca de tiempo independiente por necesidad (`satietyUpdatedAt`, `hygieneUpdatedAt`, `happinessUpdatedAt`). Al leer, se calcula cuántos puntos completos han bajado desde la marca de tiempo de cada una:

```
valorActual = max(0, valorGuardado − floor(tiempoTranscurrido / intervaloPorPunto))
```

- **Valores iniciales al eclosionar [Propuesta]:** saciedad `75`, higiene `49` y felicidad `100` (`lastPettedAt = null`), para que el aviso de higiene (`< 50`) esté activo nada más nacer y se pueda interactuar enseguida.
- **Cálculo en enteros y acciones [Propuesta]:** cada necesidad descuenta 1 punto completo al cumplirse su intervalo (saciedad cada 10 min, felicidad cada 20 min e higiene cada 15 min), acotada entre `0` y `100` y sin variación si `now < marca`. Al ejecutar una acción (`feed`, `clean`, `pet`), solo se modifica la necesidad afectada (sin tocar las otras dos):
  - Si la necesidad actual ya está en `100`, la acción no tiene efecto (no-op; en `pet` tampoco consume el enfriamiento de 30 minutos).
  - Si partía de `0` o alcanza `100`, su marca de tiempo se reinicia a `now` (sin retroceder si `now < marca`).
  - En el resto de casos, su marca de tiempo avanza en múltiplos exactos del intervalo (`marca + puntosPerdidos × intervalo`), conservando la fracción de tiempo restante hasta el siguiente punto.
- **De noche, a la mitad (issue #87) [Propuesta]:** de 23:00 a 7:00 (hora local del móvil) las tres necesidades bajan a la mitad: saciedad 3, higiene 2 y felicidad 1,5 por hora. Una noche entera gasta lo mismo que 4 horas de día, y en un día entero la felicidad pierde 60 en vez de 72.
  - Son 8 horas fijas todo el año, no la noche del paisaje: en invierno el paisaje está de noche 13 horas, se gastaría tan poco que el regalo de Oak bastaría y sería más fácil en invierno que en verano.
  - Cuenta aunque la criatura esté despierta: solo depende de la hora, y estar despierta no se guarda en la partida.
  - Cálculo en enteros: cada milisegundo de día vale 2 y cada uno de noche vale 1, y un punto se pierde al acumular `2 × intervalo`. El resto hasta el siguiente punto se guarda igual que de día, buscando el instante real en que se cumple, redondeado hacia arriba al milisegundo.
  - La noche del cambio de hora dura lo que dura de verdad (7 horas en primavera y 9 en otoño en España), porque se calcula con la fecha local.
  - En la página de pruebas, «Adelantar» echa hacia atrás las marcas de tiempo, así que cuenta como si ese tiempo hubiera pasado hasta ahora: a las 15:00, «Adelantar 12 horas» cuenta desde las 3:00, y de 3:00 a 7:00 baja a la mitad.
  - Con la nube (#75), el servidor tendrá que saber la zona horaria del jugador para calcular lo mismo que el móvil.

**Si se descuida (opción B elegida):** nunca muere. Por debajo de 25 en alguna necesidad se pone triste, hambrienta o sucia (cambia su expresión), y eso limita lo que puede hacer (#18):

| Qué le pasa                               | Entrenar                  | Combatir                |
| ----------------------------------------- | ------------------------- | ----------------------- |
| **Con hambre o sucia** (por debajo de 25) | No, hasta que la cuides   | No, hasta que la cuides |
| **Triste** (por debajo de 25)             | Sí, porque jugar la anima | No, hasta que se anime  |

- El minijuego de las bayas (#83) no se bloquea nunca, para que siempre se pueda conseguir comida.
- **La felicidad se suma al terminar la partida, antes de mirar el multiplicador** (5.5). Así, con 24 termina con 39 y la partida cuenta.

**Umbrales visuales de higiene [Propuesta]:** son dos umbrales distintos y separados del cálculo del ánimo:

- `hygiene < 50`: aviso visual suave de suciedad en la interfaz (barra e indicador en el panel).
- `hygiene < 25`: aviso visual intenso, la criatura se ve sucia (se combina con otros estados) y no puede entrenar ni combatir hasta que se limpie.

**Ánimo compuesto y estados que se juntan:** `calculateMood(needs, options)` devuelve un estado compuesto que permite distinguir al instante qué necesita la criatura aunque coincidan varias carencias o esté dormida:

- **Despierta**

| Qué le pasa                       | Qué se ve (pose)          | Acentos                                |
| --------------------------------- | ------------------------- | -------------------------------------- |
| Las tres barras por encima de 70  | Contenta                  | Destellos de alegría                   |
| Nada por debajo de 25             | Normal                    | —                                      |
| Solo saciedad por debajo de 25    | Hambrienta (sin lágrimas) | Bocadillo con manzana                  |
| Felicidad por debajo de 25        | Triste (con lágrimas)     | Bocadillo con manzana si saciedad < 25 |
| Solo higiene por debajo de 25     | Sucia                     | —                                      |
| Higiene < 25 y solo saciedad < 25 | Hambrienta y sucia        | Bocadillo con manzana                  |
| Higiene < 25 y felicidad < 25     | Triste y sucia            | Bocadillo con manzana si saciedad < 25 |

> Contenta y sucia no puede ocurrir porque contenta exige tener las tres barras por encima de 70.

- **Dormida** (para que ningún descuido pase desapercibido de noche ni sin energía)

| Qué le pasa                | Qué se ve (pose)                            | Acentos                                                      |
| -------------------------- | ------------------------------------------- | ------------------------------------------------------------ |
| Limpia                     | Dormida                                     | «zzz»                                                        |
| Sucia                      | Dormida y sucia                             | «zzz»                                                        |
| Hambrienta (saciedad < 25) | El dibujo de dormida que toque              | «zzz» + bocadillo con manzana                                |
| Se la toca (desde la 1.8)  | Dormida con un ojo abierto (limpia o sucia) | Sin «zzz»; conserva la suciedad y la manzana si corresponden |

> La tristeza y la suciedad no llevan acento porque ya se ven en el dibujo (llora o tiene manchas). Dormida no se ve triste: solo sucia o con hambre.

Cada bebé cuenta así con **11 dibujos** por especie (`happy`, `normal`, `sad`, `hungry`, `dirty`, `sad-dirty`, `hungry-dirty`, `sleeping`, `sleeping-dirty`, `peeking` y `peeking-dirty`).

### 5.4 Energía y descanso

- Máximo **5 puntos de energía** [Propuesta].
- Cada minijuego o combate iniciado **gasta 1**.
- Se recupera **1 punto cada 2 horas** (#18): de 0 a 5 en 10 horas.

  > **Por qué 2 horas y no 3:** con 3, entrar tres veces al día no servía de nada, porque no daba tiempo a recuperar energía. Con 2, entrando dos veces al día se llega al nivel 100 en los mismos 106 días, y entrando tres, en 81.

- **Sin energía**, la criatura está cansada y duerme aunque sea de día (estado visual de dormir). Dormir no gasta energía: conserva la que tenga y sigue recuperando al mismo ritmo.
- Usa la **misma técnica que las necesidades**: valor + `energyUpdatedAt`. No depende de la medianoche ni de la zona horaria.
- **Cada criatura tiene la suya** (5.17): una puede estar cansada y otra no.
- En los combates asíncronos **solo gasta energía quien ataca**. Que te reten no te cuesta nada.

### 5.5 Experiencia, niveles y evolución

- **Fuentes de experiencia (#18):** dependen de cómo juegues, en proporción y sin escalones.

  | Partida           | Experiencia | Qué cuenta                     |
  | ----------------- | ----------- | ------------------------------ |
  | Ganar un combate  | De 40 a 70  | Los PS que te quedan           |
  | Minijuego         | De 20 a 40  | La puntuación, sobre la máxima |
  | Perder un combate | De 10 a 20  | Los PS que le quitas al rival  |

- **Las 2 primeras partidas del día dan el doble,** sean minijuegos o combates.
  - Se dobla todo lo que dé la partida: la barra total y, en los minijuegos, también las de estadística (5.7).
  - Se multiplica con el bienestar: 30 puntos son 60 con el doble y 90 si además está bien cuidada (×1,5).
  - El día empieza a las **6:00**. Así, quien juega de noche no gasta el doble de dos días seguidos.
- **Los cuidados no dan experiencia**, pero la multiplican:

| Estado                     | Multiplicador |
| -------------------------- | ------------- |
| Felicidad < 25 al terminar | ×0            |
| Normal                     | ×1            |
| Todas las necesidades > 70 | ×1,5          |

- **La saciedad y la higiene cuentan como estaban al empezar la partida,** porque jugar las baja. La felicidad, como queda al terminar.
- **El medio punto que puede dejar el ×1,5 se redondea hacia arriba:** 25 puntos son 38. Primero se redondea el total y después se reparte entre las barras.

- **Niveles (#22):** del 1 al 100. Pasar del nivel `n` al siguiente cuesta `100 + 8 × n`. Lo que sobra pasa al nivel siguiente.
  - **El 100 es el último:** al llegar, lo que sobra no se guarda, y la barra se queda llena.
- **Evolución (#22):** a juvenil en el nivel 16, a adulta en el 36 y a mega en el 70, igual para las tres especies.
- **Al evolucionar, cada estadística sube su porcentaje de los juegos,** aplicado a lo que tenga en ese momento, con lo entrenado incluido:

  | Evolución                    | Nivel | PS    | Ataque | Defensa | Velocidad |
  | ---------------------------- | ----- | ----- | ------ | ------- | --------- |
  | Bulbasaur a Ivysaur          | 16    | +33 % | +25 %  | +26 %   | +33 %     |
  | Charmander a Charmeleon      | 16    | +49 % | +29 %  | +32 %   | +23 %     |
  | Squirtle a Wartortle         | 16    | +34 % | +31 %  | +23 %   | +35 %     |
  | Ivysaur a Venusaur           | 36    | +33 % | +28 %  | +28 %   | +33 %     |
  | Charmeleon a Charizard       | 36    | +34 % | +35 %  | +32 %   | +25 %     |
  | Wartortle a Blastoise        | 36    | +34 % | +31 %  | +29 %   | +34 %     |
  | Venusaur a Mega-Venusaur     | 70    | Igual | +22 %  | +33 %   | Igual     |
  | Charizard a Mega-Charizard X | 70    | Igual | +34 %  | +20 %   | Igual     |
  | Blastoise a Mega-Blastoise   | 70    | Igual | +42 %  | +15 %   | Igual     |
  - **Ejemplo:** Bulbasaur llega al nivel 16 con 23 de ataque y, al evolucionar, sube un 25 %: pasa a 28.
  - **Se cuenta una sola vez.** Los porcentajes ya salen de comparar las bases de cada fase (5.1), así que la fórmula no usa la base de la fase nueva. Las de juvenil, adulta y mega solo sirven para sacar esta tabla.
  - **Cómo se calcula sin guardarlo:** (fórmula con la base de bebé + lo entrenado) × el porcentaje de cada evolución que ya tenga. Los decimales se quitan al final. Así, lo que sube después con cada nivel también lleva el porcentaje.
  - **Los PS** quedan más altos que en los juegos: 53 en vez de 45 para Ivysaur en el nivel 16. Se revisan al probar los combates, junto con los de la mega (#36).

- **Premios del tramo final (#22),** sin ventaja en combate:
  - **Nivel 80:** un paisaje nuevo a elegir y marco plateado para el nombre.
  - **Nivel 90:** corona, un baile especial al mimarla y una tarjeta con su huella para compartir.
  - **Nivel 100:** estilo _shiny_, marco dorado y visita de Oak con un diploma y un huevo de oro para la vitrina (5.15).
- **Estado de forma en el nivel 100 (#18):** como ya no se sube de nivel, entrenar da una pequeña ventaja en los combates, hasta un máximo.
  - Baja muy despacio, tras unos días sin entrenar.
  - Solo quita esa ventaja: nunca baja el nivel ni las estadísticas, ni pelea peor de lo normal.
  - Con alguna necesidad por debajo de 25 queda en pausa, y vuelve al cuidarla.
  - Los números se deciden al probar los combates (#36).
- **Estadísticas:** PS, ataque, defensa y velocidad. Crecen con el nivel según una base por especie, más el extra por entrenar (ver 5.7).

### 5.6 Movimientos

- Cada especie tiene una **lista de movimientos por nivel**.
- Un máximo de **4 movimientos**. Al aprender un quinto, el jugador elige cuál olvidar o rechaza el nuevo.
- Cada movimiento tiene: tipo, potencia, precisión y, opcionalmente, un efecto sencillo (subir o bajar una estadística).

### 5.7 Minijuegos y entrenamiento de estadísticas

**Cada minijuego entrena una estadística concreta.** Así cada jugador configura a su criatura como quiere: dos criaturas de la misma especie pueden acabar muy distintas (una rápida y frágil, otra lenta y resistente).

- Habrá **un minijuego por estadística**, y cada uno se llama como lo que mejora: Vida, Ataque, Defensa y Velocidad (#89).
- **Los minijuegos concretos están pendientes de diseñar.** Cada partida debería durar menos de un minuto.
- Además habrá **un minijuego general**, que reparte lo ganado entre las cuatro.
- **El de las bayas** va aparte: no entrena, sirve para conseguir comida (5.16).

**Las barras (#18).** Hay una barra total y una por estadística, siempre con puntos de experiencia:

| Partida                      | Barra total | Barras de estadística        |
| ---------------------------- | ----------- | ---------------------------- |
| Minijuego de una estadística | Todo        | Todo, en la suya             |
| Minijuego general            | Todo        | Una cuarta parte en cada una |
| Combate                      | Todo        | Nada                         |

Por ejemplo, con 40 puntos en el general van 40 a la total y 10 a cada estadística.

- **Al subir de nivel suben las cuatro estadísticas,** y a cada una se le suma un **extra** según los puntos de su barra. Después, esas cuatro barras vuelven a cero y la total sigue con lo que haya sobrado.
- El juego dice cuánto ha subido cada una, y se puede mirar antes de jugar cuánto va a subir. También se ve cuánta experiencia falta para el siguiente nivel.
- El multiplicador de bienestar y el doble de las 2 primeras partidas del día (5.5) se aplican igual a todas las barras.
- **Sin decimales:** todo se guarda en enteros, igual que los precios se guardan en céntimos. Así se evitan errores de coma flotante (`0.1 + 0.2 !== 0.3`). Se divide solo al mostrarlo.
  - **Las barras de estadística** (`trainingXp`), en cuartos: 1 punto = 4 unidades, porque el general da un cuarto a cada una.
  - **El extra ya ganado** (`trainingPoints`), en unidades de 1/9900 de punto: en cada nivel se gana como mucho 24/99, y así también es un entero.

**Cómo se desbloquean (#89).** Lo que se abre ya no se vuelve a cerrar:

| Qué                         | Cuándo                                                                             |
| --------------------------- | ---------------------------------------------------------------------------------- |
| Minijuego general y bayas   | Desde el principio                                                                 |
| Los otros cuatro minijuegos | De uno en uno: el siguiente, al jugar 3 partidas **al último abierto** (no a otro) |
| Combates de entrenamiento   | En el nivel 5                                                                      |
| Combates entre usuarios     | Al ganar 3 combates de entrenamiento                                               |

Lo bloqueado lleva un candado que se puede pulsar y explica qué falta. Al desbloquear cada minijuego, un texto corto dice para qué sirve.

### 5.8 Límites del entrenamiento

**El extra por entrenar (#19 y #36)** da, como mucho, **24 puntos en una estadística y 48 entre las cuatro** al llegar al nivel 100, repartidos nivel a nivel. Es el punto de partida: se ajusta al probar los combates.

- **Al subir de nivel** se mira qué parte de la experiencia de ese nivel vino de los minijuegos de cada estadística. Con la mitad ya se llega al máximo de ese nivel.
- **Lo que pase del máximo no se pierde:** se reparte entre las demás, a partes iguales.
- **Los combates no dan extra:** solo llenan la barra total (5.7).
- **Al evolucionar, el extra también crece,** porque los porcentajes se aplican a todo (5.5).

| A qué se juega (4 partidas al día) | Extra en el nivel 100, sin contar las evoluciones |
| ---------------------------------- | ------------------------------------------------- |
| Solo a Ataque                      | +24 en Ataque y +7 en las demás                   |
| Solo al general                    | +12 en cada una                                   |
| 2 de Ataque y 2 combates           | +19 en Ataque                                     |

> **Por qué 24 / 48:** en las simulaciones, con 16 / 32 el esfuerzo se nota poco y con 32 / 64 el tipo empieza a dejar de contar. Así, entrenar sirve hasta el final y no se pueden tener las cuatro al máximo.

**Pendiente (#36):** quien solo entrena Vida o Velocidad pierde más contra quien entrena el general (gana el 34 % y el 41 %). No depende del máximo, así que se mira con los combates ya hechos.

### 5.9 Combate

- **Por turnos.** Cada criatura elige un movimiento y actúa primero la más rápida.
- **Motor determinista:** una función pura `resolveTurn(state, actions, rng) → newState`.
  - El azar (precisión, críticos) sale de un **generador aleatorio con semilla**.
  - Con la misma semilla y las mismas acciones el resultado es siempre idéntico, así que el servidor puede repetir un combate y validarlo.
- **Uno contra uno, hasta que cae uno** (#36). No hay límite de turnos ni empates.
- **Acierto:** cada movimiento tiene el suyo, como en los juegos. Con un 100 % no falla nunca. Nunca hay dos fallos seguidos ni más de dos por combate.
- **Críticos [Propuesta]:** al azar e igual de probables para todos: 1 de cada 10, con un 50 % más de daño.
- **Rivales de la máquina (#32):** para empezar, las tres especies que ya tenemos y sus evoluciones. Unas veces sale un Pokémon salvaje y otras reta un entrenador, sin saber cuál toca. Dan la misma experiencia.
  - **Su nivel:** el mismo que el tuyo el 60 % de las veces, uno menos el 20 %, dos menos el 10 % y uno más el 10 %. Nunca ha evolucionado antes que tu criatura.
  - **Su entrenamiento:** lleva en total los mismos puntos extra que tu criatura (5.8), repartidos según su estilo: atacante, defensor o equilibrado. Si la tuya no ha entrenado, el rival tampoco.
  - **Por qué así:** los combates salen igualados y hay que elegir bien los movimientos. En las simulaciones, contra la misma especie se gana entre el 56 y el 59 %.
- **Entrada retro (#33):** cada combate empieza en píxeles grandes y sin color, como en la Game Boy, y recupera el color y la nitidez en 2 o 3 segundos. Se salta con un toque y no sale con «reducir movimiento». Se hace con los mismos dibujos del juego. Antes, un boceto; si al probarla no convence, se quita.
- **Modos:**
  1. Contra la máquina (Fase 3): un rival de nivel parecido.
  2. **Asíncrono contra un amigo (Fase 4):** luchas contra una copia de su criatura, controlada por la máquina.
  3. En tiempo real (Fase 5): las acciones del rival llegan por Supabase Realtime.

Los tres modos usan **el mismo motor**. Solo cambia de dónde llegan las acciones del rival.

### 5.10 Saludo de Oak al volver

**Orden al abrir el juego (#93):** la intro, la pantalla de actualización si hay una versión nueva, Oak si toca y el juego. La intro sale siempre, sin sonido, y se salta con un toque.

- **Menos de 3 horas** desde la última visita: se entra directo al juego.
- **3 horas o más:** el profesor Oak saluda al jugador. A las 3 horas exactas ya saluda.
- Si la hora del móvil se ha atrasado, no saluda.
- **Qué dice:** saluda por el nombre y cuenta todas las necesidades bajas (menos de 25) en una sola frase.

| Estado         | Frase                                                                              |
| -------------- | ---------------------------------------------------------------------------------- |
| Todo bien      | ¡Hola, Antonio! Charmander está muy bien. ¡Se nota que lo cuidas!                  |
| Saciedad baja  | ¡Hola, Antonio! Charmander tiene hambre.                                           |
| Higiene baja   | ¡Hola, Antonio! Charmander necesita un baño.                                       |
| Felicidad baja | ¡Hola, Antonio! Charmander te ha echado de menos.                                  |
| Varias bajas   | ¡Hola, Antonio! Charmander tiene hambre, necesita un baño y te ha echado de menos. |
| Huevo          | ¡Hola, Antonio! ¡Corre, el huevo se está abriendo!                                 |

El huevo solo tiene una frase porque eclosiona como mucho en 1 hora: cuando Oak saluda, a las 3 horas, siempre está listo para abrirse.

### 5.11 Nombre del jugador

- **De 3 a 12 caracteres**, contando los espacios. Si un nombre no cabe, se puede poner un apodo.
- **Solo letras**, con tildes y ñ, y espacios entre palabras («Ana María»). Sin números, símbolos ni emojis.
- Los espacios de más no dan error: se quitan los del principio y el final, y entre palabras se deja uno solo.

**Nombre y código de amigo (#79, Fase 4):**

- **El nombre es solo visual.** Se puede repetir y cambiar siempre que se quiera, también sin conexión.
- **El código identifica a cada jugador.** Lo crea el servidor al registrarse, no se repite y no cambia nunca. Son 6 letras y números, sin los que se confunden (0/O, 1/I/L): por ejemplo, `K7M-4QX`.
- **Para añadir a un amigo** se usa su código o un enlace de invitación que lleva ese mismo código. Antes de enviar la solicitud se ve su nombre, para comprobar que es él.
- **En el juego solo se ve el nombre.** El código sale únicamente en la pantalla de amigos, con un botón para copiarlo.

**Apodo de la criatura (#99):**

- **Al nacer, lo pregunta Oak:** «¿Quieres ponerle un apodo a Bulbasaur?». Se puede decir que no y ponerlo más adelante.
- **En «Mis Pokémon» se pone, se cambia o se quita.** Al quitarlo, vuelve el nombre de la especie.
- **Las mismas reglas que el nombre del jugador:** de 3 a 12 caracteres.
- **Un cambio cada 7 días.** El primer apodo no cuenta para ese límite; quitarlo, sí. Mientras tanto, el botón sale apagado con lo que falta y un mensaje: «Bulbasaur todavía se está acostumbrando a su nombre». Antes de guardarlo se pide confirmación.
- **Al evolucionar, se queda.** Si no tiene, pasa a llamarse como la nueva especie: de Bulbasaur a Ivysaur.
- **Dónde sale:** en el cuadro de la casa, en los mensajes, cuando habla Oak y en los combates. En sus datos se ve también la especie.

**Símbolo de macho (♂) o hembra (♀) (#99):**

- **Al azar al nacer, mitad y mitad.** Se guarda y no cambia nunca, tampoco al evolucionar.
- **Se ve en «Mis Pokémon»,** en los datos de cada criatura, junto al nombre: «Hojita ♀».
- **Las que ya hayan nacido** lo reciben una sola vez, sin perder la partida.
- **Las aves legendarias, Mewtwo y Mew no tienen,** como en los juegos.
- **De momento es solo un detalle:** no cambia las estadísticas ni los dibujos.
- **No depende solo del color:** se distingue por la forma y lleva el texto «Macho» o «Hembra» para los lectores de pantalla.

### 5.12 Primera partida

El profesor Oak guía al jugador hasta que tiene su huevo:

1. **Bienvenida:** se presenta, cuenta que ha encontrado unos huevos y pregunta el nombre.
2. **Elección:** se toca un huevo y se confirma con «¡Te elijo a ti!». Hasta confirmar, se puede tocar otro.
3. **Explicación:** entrega el huevo, explica cuándo nace y cómo darle calor, y se despide.
4. Se pasa a la pantalla del huevo.
5. **Eclosión [Propuesta]:** al tocar el huevo listo se ve la animación (apartado 5.2).
6. **Oak vuelve [Propuesta]:** con la criatura a su lado, dice frase a frase (se pasan tocando):
   - «¡Enhorabuena, {nombre}! ¡Tu {criatura} ya ha salido del cascarón!»
   - «A partir de hoy cuidarás de él. Sus barras te dirán lo que necesita.»
   - «Si tiene hambre, dale de comer. Si está sucio, límpialo. Y dale mucho cariño.»
   - «¡Espero que lo paséis muy bien juntos en vuestra nueva aventura!»
   - «Pasaré de vez en cuando a ver cómo estáis. ¡Hasta pronto, {nombre}!»
7. **Casa [Propuesta]:** la criatura en su paisaje, con la hora real, el cuadro del nombre y las barras y los botones de cuidar. El cuadro sale **abierto** justo después de este paso, para que se vea cómo funciona, y **cerrado** las siguientes veces que se abre el juego (no se guarda nada nuevo). Al cuidarla, el cuadro se queda como esté; si estaba cerrado con el «!» rojo y la acción sube la necesidad por encima de 25, el aviso desaparece.

Al terminar la animación sale la flecha en el cuadro de texto: se pasa a Oak cuando el jugador toca, por si quiere quedarse mirando a su criatura. La criatura se guarda como nacida en ese toque; si se cierra el juego antes, al volver el huevo sigue listo y se ve otra vez la eclosión. Si se cierra mientras habla Oak, al volver se va directo a la casa. **Restos de cáscara [Propuesta]:** la criatura nace con la higiene a 49 a propósito, para que lo primero que haga el jugador sea limpiarla; pero entre 25 y 49 la criatura se ve limpia (el dibujo de sucia sale por debajo de 25) y solo avisa la barra naranja. Para que se vea que hay algo que limpiar, al nacer quedan en el suelo trozos rotos de la cáscara de su huevo en estilo anime (`eggshell-bulbasaur.webp`, `eggshell-charmander.webp`, `eggshell-squirtle.webp`), a tamaño mediano (`×1,35` respecto al dibujo base, apoyados en el suelo), con el color y patrón de la parte de abajo de cada huevo por fuera y crema por dentro, dejando el centro despejado para la criatura. Aparecen en la eclosión, con el destello en blanco, cuando desaparece el huevo, y siguen en el mismo sitio al llegar a la casa. Se atenúan al limpiar y se quitan la primera vez que se completa la limpieza, ya no vuelven. No se guarda nada nuevo: la higiene guardada solo cambia al limpiar (siempre a 100), así que mientras siga en 49 es que nunca se la ha limpiado. Cada cambio de pantalla fuera de las de Oak (de Oak al huevo, de la eclosión a Oak, de Oak a la casa y del saludo al juego) se hace con un fundido a negro: medio segundo para irse y 0,7 s para aparecer. Los textos no empiezan a escribirse hasta que la pantalla nueva se ve entera.

El huevo empieza a contar al confirmar la elección, no al terminar la explicación. Si se cierra el juego a medias, al volver se sigue por lo último guardado: con nombre, por la elección; con huevo, directamente por el juego.

Las necesidades **empiezan a contar al eclosionar**, no al elegir el huevo: en ese momento se ponen los valores iniciales (apartado 5.3). Mientras es un huevo, no se muestran ni se usan.

### 5.13 Textos de los diálogos

- Se escriben **letra a letra**, a 18 ms por letra.
- **Un toque completa la frase** y el siguiente pasa a la próxima. En las pantallas de Oak vale tocar en cualquier sitio.
- Con `prefers-reduced-motion`, la frase sale entera.

### 5.14 Fondos, ciclo día/tarde/noche, luna y dormir

- **Paisajes por especie:** cada criatura tiene un único dibujo vertical de día en WebP (`src/assets/backgrounds/`), con el suelo a la misma altura, el centro despejado y solo cielo en la parte superior para el panel de estado y la luna. Es puramente decorativo: no modifica las necesidades ni se guarda en la partida.
- **Pantallas altas (app instalada):** el paisaje ocupa todo el ancho y se apoya abajo. El hueco que queda arriba se rellena con el color del cielo de cada dibujo, en lugar de ampliar la imagen y recortar los lados.
  - **Bulbasaur:** campo con árboles y flores.
  - **Charmander:** volcán de rocas moradas con la lava en una imagen transparente aparte (`charmander-lava.webp`) para que siga brillando de noche. La llama de su cola sube y baja siempre, desde la punta de la cola, y de noche da una luz tenue en el suelo y en la piel que tiene cerca. Las «zzz» de Charmander dormido se mantienen encima del volcán.
  - **Squirtle:** lago con montañas detrás y hierba en la orilla.
- **Tarde y noche por CSS:** se generan tiñendo el fondo diurno con filtros y degradados CSS, añadiendo estrellas discretas y la luna de noche.
- **Horarios aproximados para España:**

| Época                                                  | Día          | Tarde         | Noche        |
| ------------------------------------------------------ | ------------ | ------------- | ------------ |
| Invierno (noviembre a febrero)                         | 8:00 a 16:59 | 17:00 a 18:59 | 19:00 a 7:59 |
| Primavera y otoño (marzo, abril, septiembre y octubre) | 8:00 a 18:59 | 19:00 a 20:59 | 21:00 a 7:59 |
| Verano (mayo a agosto)                                 | 7:00 a 19:59 | 20:00 a 21:59 | 22:00 a 6:59 |

- **Luna:** situada arriba a la derecha, algo separada de la esquina; siempre fija. El panel de necesidades abierto ocupa todo el ancho y la tapa mientras está abierto: la luna no se mueve. En pantallas estrechas, cada barra del panel pasa a su propia línea, debajo del nombre, para que siempre se lea bien. Sigue la fase real calculada a partir de la fecha (ciclo sinódico de ~29,53 días, sin conexión y coherente entre jugadores). El dibujo procede del mapa de la cara visible de la Luna de la NASA (Lunar Reconnaissance Orbiter / NASA Scientific Visualization Studio), citado en el proyecto.
- **Reflejo en el lago:** de noche, la luna se refleja en el agua del paisaje de Squirtle, justo debajo de ella y con un brillo suave en movimiento. Brilla más cuanto más iluminada está y no aparece con luna nueva.
- **Dormir y despertar (desde la tarea 1.8) [Propuesta]:** la criatura duerme cuando es de noche (según la hora del móvil) o cuando se queda sin energía (`<= 0`). Al tocarla dormida, o al pulsar uno de los botones de cuidar:
  - **Se despierta si le queda energía (`> 0`) o si alguna necesidad está baja (`< 25`: hambre, suciedad o tristeza).** Primero abre un ojo (`peeking`) y después se despierta del todo. Así, aunque esté agotada, se puede atender lo que necesita.
  - **Si no le queda energía y todas sus necesidades están bien:** al **tocarla dormida**, abre un ojo unos 2 segundos, te ve y sigue durmiendo.
  - **Si se pulsa un cuidado mientras duerme**, primero hace lo mismo que al tocarla: abre un ojo durante **2 segundos** (limpia o sucia), se levanta y entonces empieza el cuidado (aparece la baya, la esponja o la luz de mimar). Mientras tanto, los botones están desactivados. A diferencia de tocarla, con un cuidado **siempre** se levanta, porque los cuidados funcionan siempre. Si ya tenía el ojo abierto, el cuidado empieza cuando termina esa espera; si estaba despierta, empieza en el momento.
  - Despertarla **no modifica ninguna barra** (evita subir felicidad tocándola sin parar).
  - Una vez despierta, si pasan **5 minutos** sin tocar nada (ni a ella ni los botones), vuelve a dormirse. Cada toque reinicia esa cuenta.
  - Que esté despierta no se guarda: si se cierra el juego de noche, al volver está dormida otra vez.
  - **Excepción: el día que nace.** Después de la eclosión no se duerme mientras el jugador siga en el juego, aunque sea de noche. Si naciera de noche y se durmiera nada más llegar a casa, el jugador no podría jugar con ella hasta el día siguiente. Como está despierta, los cuidados empiezan en el momento, sin abrir un ojo antes. Al volver a abrir el juego, ya sigue las reglas normales. No se guarda nada nuevo.
  - Mientras no haya minijuegos ni combates, nada gasta energía y empieza con 5, así que siempre se despierta al tocarla.
- **Botones de cuidar (desde la tarea 1.8):** la energía limita los minijuegos y los combates, **nunca los cuidados**. «Comer», «Limpiar» y «Mimar» funcionan siempre, también de noche o sin energía (si estaba agotada y sus necesidades están bien, vuelve a dormirse al terminar el cuidado). «Comer» y «Limpiar» salen desactivados cuando su necesidad está al 100 %, porque no servirían de nada; solo se apagan, sin texto debajo, para que el botón no cambie de tamaño y el paisaje no salte. Mientras «Mimar» espera, el corazón sube y encoge un poco para que quepan los minutos debajo sin que el botón crezca: la barra de botones mide siempre lo mismo. «Mimar» **no se desactiva nunca por estar al 100 %**: mimarla siempre viene bien. Con la felicidad al 100 no suma nada ni empieza la espera, así que se puede mimar todas las veces que se quiera; por debajo de 100 suma +24 y espera sus 30 minutos.
- **Animaciones de cuidar (#68):** durante «Comer», «Limpiar» y «Mimar», la barra inferior se sustituye por un cuadro retro de la misma altura (`CarePromptBar`), sin botón, que escribe la indicación letra a letra (`useTypewriter`) igual que los demás diálogos, sin desplazar el paisaje. Ninguna animación se puede saltar ni cancelar: la necesidad solo cambia al completar la animación. En «Limpiar» y «Mimar», la zona de la criatura recibe el foco automáticamente al empezar y responde también con teclado (`Space` / `Enter`). Todas respetan `prefers-reduced-motion`.
  - **Comer:** sprites WebP anime transparentes sin fondo (mismo estilo que las criaturas del juego, no pixel art) con una baya por especie que sube desde el botón «Comer» hasta la criatura. **Bulbasaur** hace salir dos látigos cepa, agarra una **Baya Meloc** y se la acerca a la boca en tres bocados hasta terminarla (entera → mordida → último trozo → nada), replegando después los látigos. Los látigos siguen el dibujo oficial: nacen en la base del bulbo por detrás (el del otro lado nace escondido detrás de la cabeza y asoma por su borde, sin corte), miden el 7 % del ancho del bulbo, son verde oliva con contorno verde oscuro (el mismo del contorno del bulbo) y acaban en un capullo que es la misma piel ensanchada, sin cortes. Los dos sujetan la baya por los lados, en espejo y un poco por debajo de su centro, y la suben con el mismo movimiento hasta la boca: la parte de arriba de la baya toca la boca abierta, así que la muerde sin levantar el cuello. Van pegados al dibujo (se mueven con él cuando bota) y los anima el navegador con CSS y SVG, no React fotograma a fotograma, para que vaya fluido en el móvil. **Charmander** (**Baya Caoca**) y **Squirtle** (**Baya Aranja**) ven subir la baya hasta sus manos y la comen en dos bocados hasta terminarla. Si la criatura estaba sucia, sigue viéndose sucia durante toda la secuencia, incluida la sonrisa final. En Charmander, la llama de la cola se mantiene encendida y animada (y da luz de noche) en todos los fotogramas de comer mediante `CharmanderSprite`. Al terminar, la saciedad sube +30, la criatura sonríe contenta con destellos y rayos de luz del color de su tipo y el mensaje dice «¡Qué rica!».
  - **Limpiar:** aparece una esponja de baño con espuma en estilo anime (`sponge.webp`). Solo cuenta frotar **encima de la criatura** (pasar el dedo por una esquina vacía no suma progreso). Al frotar, la capa sucia se borra por donde pasa la esponja, salen burbujas de espuma y la espuma va cubriendo la esponja hasta completarla. Si la limpieza se queda a medias de noche, no se redibuja el barro mientras no termine. También se puede limpiar con higiene entre 25 y 99 (p. ej. al nacer con 49 y los restos de cáscara, que se atenúan y desaparecen al terminar). Al acabar, la higiene sube a 100, la criatura sonríe unos 2 segundos (incluso si sigue teniendo hambre), salen destellos azul-blancos y el mensaje dice «¡Ha quedado reluciente!».
  - **Mimar:** una luz suave se mueve sobre la cabeza indicando dónde acariciar. Al arrastrar el dedo, la luz sigue al dedo, la criatura se inclina hacia él y salen corazones; si está limpia, cierra los ojos sonriendo (incluso si tiene hambre, y al terminar vuelve a su cara de hambre con la manzana), y si está sucia, conserva su aspecto sucio. A la tercera caricia termina con un arco de corazones durante unos 2 segundos, «¡Qué feliz está {criatura}!» (con el nombre de cada criatura) y +24 de felicidad (si no estaba ya en 100).

### 5.15 Vitrina de recuerdos

- Está en la casa **desde que nace** (#22 y #95), con el trozo de cáscara como primer recuerdo, y tiene un apartado para ella sola.
- Se va llenando durante todo el juego: la primera evolución, el primer combate ganado, rachas de cuidados, minijuegos…
- **Lo que falta también se ve,** apagado, con qué es y cómo conseguirlo.
- **Dónde se ve:** en su propio apartado del menú de la casa (#99), con un fondo de vitrina con baldas. No sale en el paisaje. Antes de hacerla, un boceto.
- La lista completa se decide en la #95.

### 5.16 Comida (#83, Fase 2)

La comida es limitada: cada vez que come gasta una baya.

**Cuánto llena cada baya.** El hambre por hora no cambia al crecer; lo que cambia es que cada baya llena menos:

| Fase          | Normal | Especial | Bayas al día |
| ------------- | ------ | -------- | ------------ |
| Bebé          | +30    | +60      | Unas 4       |
| Juvenil       | +25    | +50      | Unas 5       |
| Adulta y mega | +20    | +40      | Unas 6       |

> **Por qué no baja más deprisa:** estaría hambrienta casi siempre que se entrara en el juego.

**Cuáles son:**

| Especie    | Normal | Especial |
| ---------- | ------ | -------- |
| Bulbasaur  | Meloc  | Ziuela   |
| Charmander | Caoca  | Higog    |
| Squirtle   | Aranja | Pasio    |

**Cómo se consiguen:**

- **Al nacer,** Oak da 5 normales.
- **Por entrar cada día,** Oak da una cesta con las bayas de ese día, que mejora con los días seguidos. Después del sexto se repite del 4 al 6, y si se falla un día se vuelve al 1. El día empieza a las 6:00, como en 5.5:

  | Día seguido | 1   | 2   | 3   | 4   | 5   | 6   |
  | ----------- | --- | --- | --- | --- | --- | --- |
  | Normales    | 1   | 2   | 3   | 2   | 2   | 3   |
  | Especiales  | –   | –   | 1   | –   | –   | 1   |

- **Con el minijuego de las bayas,** de 1 a 3 según cómo se juegue. Es del entrenador: no gasta energía, ni da hambre, ni ensucia. De juvenil y adulta da más, y con una partida perfecta puede salir una especial, pocas veces.
- **Ayuda:** si no quedan bayas y la saciedad está por debajo de 25, Oak da una.

**Cuántas se guardan:** 10 normales y 5 especiales, contadas aparte. Ese máximo se revisa en dos casos, y los números se deciden al simularlo todo junto (#28):

- **Al crecer a juvenil y a adulta:** 10 bayas son más de 2 días de comida para un bebé, pero menos de 2 para una adulta.
- **Con cada criatura nueva:** se podrán guardar más, y también subirá el regalo de Oak.

**En el botón «Comer»** se ve cuántas quedan. Si hay de las dos clases, se elige; y si la especial no se va a aprovechar entera, avisa antes.

### 5.17 Varias criaturas (#82)

| Cuándo                                         | Qué se consigue                                                    |
| ---------------------------------------------- | ------------------------------------------------------------------ |
| La primera llega a adulta (nivel 36)           | Una segunda: uno de los otros dos iniciales o, más adelante, Pichu |
| Megaevoluciona (nivel 70)                      | Una de las tres aves, a elegir: Articuno, Zapdos o Moltres         |
| Llega al nivel 100                             | Mewtwo o Mew, a elegir                                             |
| Cada una de las siguientes que llegue a adulta | Otra más                                                           |

- **Se cuidan todas a la vez** y se puede cambiar de una a otra siempre que se quiera. No es obligatorio tener más de una.
- **La energía y la experiencia son de cada una.** Con varias se puede jugar más al día, pero ninguna sube más deprisa.
- **«Mis Pokémon» (#99):** el equipo, con seis huecos. Cada una sale con su cara, y la que está contigo, marcada. Los huecos vacíos se ven apagados, sin pista de cuál será, y al pulsarlos explican cómo se consigue otra.
- **Con más de 6, Oak guarda las que sobran.** El jugador elige cuáles se quedan con él y puede intercambiarlas. Con Oak no pierden nivel ni estadísticas, y vuelven con las tres barras al 70: están bien, pero para el ×1,5 hay que cuidarlas (5.5).
- **Pichu** solo puede salir como segunda criatura, no al empezar. Evoluciona a Pikachu y a Raichu, que tiene mega, así que tiene cuatro fases como las demás. Es la única excepción de la segunda generación.
- **Primero solo se hace la segunda** (3.10), con los iniciales que ya hay. Va antes de la Fase 4 porque cambia cómo se guarda la partida, y las tablas dependen de eso. Pichu, los legendarios y el intercambio con Oak van después.
- **Pendiente:** si el doble de las 2 primeras partidas del día (5.5) es de cada criatura o uno solo para todas.

## 6. Arquitectura

### 6.1 Estructura de carpetas [Propuesta]

```
src/
  assets/
    backgrounds/ ← paisajes diurnos y capa de lava en WebP
    creatures/   ← sprites de criaturas, huevos y fogata en WebP
  game/          ← TypeScript puro: SIN React, SIN navegador, SIN Supabase
    data/        ← especies, movimientos, evoluciones (datos fijos)
    needs.ts     ← necesidades, desgaste y ánimo compuesto
    timeOfDay.ts ← día, tarde y noche según época y hora local
    moon.ts      ← fase real de la luna (~29,53 días)
    energy.ts
    xp.ts        ← experiencia, niveles, multiplicador
    battle/      ← motor de combate
    rng.ts       ← generador aleatorio con semilla
  storage/
    SaveRepository.ts      ← interfaz: cargar / guardar
    localRepository.ts     ← implementación con localStorage (Fases 1–3)
    supabaseRepository.ts  ← implementación con Supabase (Fase 4)
  ui/
    backgrounds/ ← HabitatBackground y Moon
    creatures/   ← componentes de las criaturas (dibujos en WebP)
    screens/     ← elegir inicial, huevo, casa, minijuegos, combate
    components/
  hooks/
```

**Regla clave:** `src/game/` no importa nada de React ni del navegador. Así:

- se prueba con tests sin interfaz;
- en la Fase 4 el mismo código se ejecuta en las Edge Functions de Supabase (Deno).

### 6.2 Datos fijos en código, no en la base de datos

Las especies, los movimientos y las evoluciones van en `src/game/data/`:

- solo cambian al publicar una versión nueva;
- se versionan con Git;
- no gastan consultas.

### 6.3 Criaturas, huevos, fogata y fondos (sprites estilo anime)

Cada criatura es un componente de React que muestra su sprite WebP con fondo transparente (estilo anime fiel a los diseños originales, en `src/assets/creatures/`):

```tsx
<HabitatBackground species="charmander" timeOfDay="night" now={now}>
  <Creature species="charmander" stage={1} mood={mood} timeOfDay="night" />
</HabitatBackground>
<Egg species="charmander" warming showCampfire />
<Campfire lit />
```

Cada bebé cuenta con **11 sprites** según su pose (`happy`, `normal`, `sad`, `hungry`, `dirty`, `sad-dirty`, `hungry-dirty`, `sleeping`, `sleeping-dirty`, `peeking`, `peeking-dirty`), precargados por especie, más la esponja anime para «Limpiar», los 3 sprites de restos de cáscara anime (mostrados a tamaño mediano `×1,35`), las 3 bayas (con versión mordida y último trozo para Meloc) y las poses de «Comer» por especie (morder/masticar en Bulbasaur; primer y segundo mordisco más masticado en Charmander y Squirtle; y sus equivalentes sucios más sonrisa final sucia), acentos superpuestos combinables (destellos, «zzz» y bocadillo con manzana), llama de la cola de Charmander animada (también durante «Comer») y movimiento por CSS. Los huevos tienen un diseño propio por especie sobre una fogata encendida por capas o apagada. Todas las animaciones se hacen con CSS y respetan `prefers-reduced-motion`.

**Tamaño en la casa (#25),** en porcentaje del ancho de la pantalla y con los pies siempre a la misma altura:

| Bebé | Juvenil | Adulta | Mega |
| ---- | ------- | ------ | ---- |
| 43 % | 50 %    | 80 %   | 80 % |

**Tamaño en los combates (#33):** se mantiene el orden real de alturas, pero suavizado con la raíz cuadrada para que las pequeñas se vean bien. Venusaur es el 100 %:

| Familia | Bebé | Juvenil | Adulta | Mega  |
| ------- | ---- | ------- | ------ | ----- |
| Planta  | 59 % | 71 %    | 100 %  | 110 % |
| Fuego   | 55 % | 74 %    | 92 %   | 92 %  |
| Agua    | 50 % | 71 %    | 89 %   | 89 %  |

El tamaño no da ventaja: solo cambia lo que se ve.

### 6.4 Guardado

**Automático, sin botón de guardar.** La partida se guarda justo después de cada acción del jugador:

- escribir el nombre;
- elegir la criatura inicial;
- cerrar el saludo de Oak;
- dar calor al huevo;
- eclosionar;
- comer, limpiar y mimar.

**El paso del tiempo no se guarda.** Como las necesidades se guardan como valor + marca de tiempo (apartado 5.3), mientras la app está abierta o cerrada no cambia nada guardado: se recalcula al cargar. Por eso no hace falta guardar cada cierto tiempo ni al cerrar la app (en el móvil, el sistema puede cerrarla sin avisar).

**Quién hace qué:**

- `SaveRepository` (tarea 1.5) solo sabe **cargar**, **guardar** y **avisar** de que otra pestaña ha guardado. No decide cuándo.
- `useGame` (tarea 1.9) decide **cuándo**: las pantallas le avisan de cada acción del jugador; él la aplica con `applyPlayerAction` (`src/game/playerAction.ts`) a la hora de ese momento y, si cambia algo, llama a `save()`. `useSave` carga la partida al abrir y cuando cambia en otra pestaña, y guarda lo que le pasa `useGame`.

**Qué se guarda:** la versión, el nombre del jugador (`playerName`), la hora de la última visita (`lastVisitAt`) y la criatura. El nombre y la última visita valen `null` hasta que se conocen. La última visita se apunta al elegir huevo, al entrar directo al juego y al cerrar el saludo de Oak.

**Al cargar** hay tres casos:

1. No hay partida guardada → partida nueva (`{ version: 1, playerName: null, lastVisitAt: null, creature: null }`) y se muestra la bienvenida de Oak.
2. Partida de la versión actual → se usa tal cual.
3. Partida de una versión anterior → se migra a la actual con el número de `version`. Si el dato está roto, se trata como partida nueva.

**Partida de una versión posterior a la del código** (por ejemplo, una pestaña antigua abierta): `load()` y `save()` fallan con `UnsupportedVersionError` y no tocan lo guardado. Se pide al jugador que recargue la página para seguir por donde iba. Está protegido desde la versión 1 porque, una vez publicado, el código antiguo ya no se puede cambiar.

**Si el móvil tenía la hora adelantada y se corrige,** quedan guardadas horas que aún no han llegado. `fixFutureTimes` (`src/game/clock.ts`) las cambia por la de ese momento, al abrir y con el juego abierto: lo que «aún no ha pasado» cuenta como si acabara de pasar. Así mimar espera 30 minutos como mucho y el huevo tarda 60 como mucho, y la energía y las barras siguen su ritmo. No se quita nada de lo conseguido.

**Si el navegador no deja guardar datos,** la partida no se puede abrir: se explica en la pantalla de error (`StorageBlockedError`).

**Con el juego abierto en dos pestañas** (en Android, la app instalada y Chrome comparten la partida) manda siempre lo último que se ha guardado. Cuando una guarda, `SaveRepository` avisa a las demás con `subscribe()` y cargan la partida nueva sin avisar al jugador. También lo miran al volver a ellas. Si aun así una se queda atrás, `save()` falla con `StaleSaveError`, no toca lo guardado y carga lo nuevo: se pierde esa última acción, pero nunca la partida. Si lo que ha guardado la otra no se entiende (puede ser de una versión más nueva), no se toca y se pide recargar.

**Antes de publicar la versión 2 es obligatorio** escribir la migración de la versión 1 a la 2, con su test, para que nadie pierda su partida.

## 7. Base de datos (Fase 4)

### 7.1 Tablas

| Tabla       | Campos principales                                                                                                                                                                                                                                                                                |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `profiles`  | `id` (= usuario de Auth), `username` (se puede repetir), `friend_code` (único, no cambia)                                                                                                                                                                                                         |
| `creatures` | `id`, `owner_id` (varias por persona, 5.17), `species_id`, `nickname`, `stage`, `level`, `xp`, `satiety`, `hygiene`, `happiness`, `satiety_updated_at`, `hygiene_updated_at`, `happiness_updated_at`, `energy`, `energy_updated_at`, `hatch_at`, `training_points` (JSON: puntos por estadística) |

> `training_points` guarda lo entrenado en cada estadística (5.7): las barras del nivel actual y el extra ya ganado. En local son `trainingXp` y `trainingPoints` (#19).
>
> Las estadísticas finales **no se guardan**: se calculan con especie + nivel + `training_points`. Guardar un dato que se puede calcular es duplicarlo, y los duplicados acaban desincronizándose.
> | `creature_moves` | `creature_id`, `move_id`, `slot` (1–4) |
> | `friendships` | `user_id`, `friend_id`, `status` (pendiente / aceptada) |
> | `battles` | `id`, `attacker_id`, `defender_id`, `seed`, `status`, `winner_id`, `created_at` |
> | `battle_turns` | `battle_id`, `turn`, `actor`, `move_id`, `result` (JSON) |

### 7.2 Seguridad

- **Row Level Security** activado en todas las tablas. Un usuario solo lee y modifica lo suyo; puede **leer** la criatura de sus amigos aceptados.
- **El cliente nunca escribe directamente** la experiencia, el nivel, las estadísticas ni el resultado de un combate. Envía acciones ("dar de comer", "terminar minijuego", "combatir") a Edge Functions, que las repiten con `src/game/` y guardan el resultado (7.3).
- Antes de la Fase 4 todo es local y modificable por el jugador. Se acepta porque son partidas de prueba.

### 7.3 Jugar sin conexión (#75)

- **Se juega a todo en local, con o sin internet,** menos a los combates con amigos.
- **Registrarse es opcional.** Sirve para guardar la partida en la nube, seguir en otro móvil y combatir con amigos. A quien no se registra, un aviso le recuerda que su criatura solo está en ese móvil. Dónde sale se decide en la #44.
- **Se suben todas las acciones, no la partida entera.** El móvil aplica cada acción al momento y la apunta con un identificador único y su hora. Al conectarse envía la lista; el servidor las repite con `src/game/`, comprueba esperas, energía y horas, y calcula él el nivel.
  - Una acción se borra del móvil solo cuando el servidor confirma que la tiene. Si llega dos veces, cuenta una.
  - Al registrarse se sube la lista desde el huevo.
  - Con dos móviles, se juntan por orden de hora y se descartan las que ya no valgan.
  - Mientras quede algo por enviar, el juego avisa de que está pendiente de guardar: si se borra la app antes, se pierde.
- **Trampas:** sin conexión se puede mentir en la hora o en la puntuación. La energía y las esperas ponen un límite, y entre amigos es suficiente.
- **Las criaturas de prueba de ahora** se pasan a mano una sola vez, porque el juego todavía no apunta las acciones.
- **Pendiente (#40):** cuánto puede crecer la lista si alguien juega meses sin registrarse.

## 8. Fases

| Fase | Contenido                                                                                                                   | Resultado jugable          |
| ---- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| 0    | Repositorio, herramientas, CI, despliegue                                                                                   | URL vacía publicada        |
| 1    | Elegir inicial, huevo, necesidades, guardado local, WebP de las fases bebé                                                  | Cuidar a la criatura       |
| 2    | Energía, minijuegos, experiencia, niveles, movimientos, evolución, WebP juvenil, adulta y mega, comida y abrir sin internet | Entrenar y evolucionar     |
| 3    | Motor de combate + combate contra la máquina, menú de la casa y segunda criatura                                            | Combatir                   |
| 4    | Supabase: cuentas, tablas, RLS, Edge Functions, amigos, combates asíncronos                                                 | Jugar con amigos           |
| 5    | Combates en tiempo real, notificaciones push                                                                                | Retos en directo           |
| 6    | Mejoras: fondos con vida, música, paisajes, vitrina… Se hacen en ratos libres, sin esperar a las demás fases                | El mismo juego, más bonito |

### 8.1 Partes de cada fase

Las fases se planifican en detalle al llegar a ellas: lo aprendido en una cambia cómo se planifica la siguiente.

**El número de cada parte es su nombre, no su orden.** El orden en que se hacen es el del tablero de GitHub.

**Columna "Escribe / revisa":** propuesta siguiendo el principio "escribe quien menos domina esa capa" (el autor es de frontend y el amigo de backend). **Todo está pendiente de decidir entre los dos, salvo la Fase 0.**

#### Fase 0 — Preparar el proyecto ✅ decidida

| #   | Parte         | Qué es                                                                  | Capa         | Escribe / revisa  |
| --- | ------------- | ----------------------------------------------------------------------- | ------------ | ----------------- |
| 0.1 | Repositorio   | Crear el repositorio, añadir al colaborador, proteger `main`            | —            | **Autor**         |
| 0.2 | Proyecto base | Vite + React + TypeScript + Tailwind, oxlint, Prettier y carpetas       | Herramientas | **Autor** / Amigo |
| 0.3 | CI            | Vitest + GitHub Actions (lint, tipos, tests y build en cada PR)         | DevOps       | **Autor** / Amigo |
| 0.4 | Despliegue    | URL de previsualización por PR con Cloudflare Workers (ver apartado 10) | DevOps       | **Amigo** / Autor |

#### Fase 1 — Cuidar a la criatura

| #    | Parte                 | Qué es                                                                                  | Capa           | Escribe / revisa                    |
| ---- | --------------------- | --------------------------------------------------------------------------------------- | -------------- | ----------------------------------- |
| 1.1  | Contrato de tipos     | `types.ts`: la forma de los datos (criatura, necesidades, ánimo, fases). **Va primero** | Lógica         | Autor / Amigo                       |
| 1.2  | Datos de las especies | Las 3 criaturas: nombre, tipo, estadísticas base, fases                                 | Lógica (datos) | Autor / Amigo                       |
| 1.3  | Huevo                 | Cuándo eclosiona y "Dar calor", con tests                                               | Lógica         | Autor / Amigo                       |
| 1.4  | Necesidades y ánimo   | Desgaste con el tiempo, comer, limpiar, mimar y cálculo del ánimo, con tests            | Lógica         | Autor / Amigo                       |
| 1.5  | Guardado              | `SaveRepository` + `localStorage` + versión para migraciones                            | Lógica / datos | Autor / Amigo                       |
| 1.6  | Criaturas en WebP     | 3 bebés × 5 ánimos, con animaciones                                                     | Interfaz       | **Pendiente** (probablemente Amigo) |
| 1.7  | Componentes           | Barras de necesidades y botones de acción                                               | Interfaz       | Amigo / Autor                       |
| 1.8  | Pantallas             | Elegir inicial, huevo y casa (primero con datos de prueba)                              | Interfaz       | Amigo / Autor                       |
| 1.9  | Unirlo todo           | `useGame`: conecta pantallas, lógica y guardado                                         | Las dos        | Juntos                              |
| 1.10 | PWA                   | Manifest e iconos, cuando estén el nombre y las criaturas                               | Interfaz       | Amigo / Autor                       |
| 1.11 | Probar en los móviles | Jugar unos días y apuntar fallos como _issues_                                          | —              | Juntos                              |

**1.11, terminada (2026-12-29):** probado en los móviles desde el 25 de diciembre. No hace falta una tarea abierta para esto: seguimos probando mientras se hace el resto, y cada fallo que salga se apunta en su propia _issue_.

#### Fase 2 — Entrenar y evolucionar

| #    | Parte                       | Qué es                                                                      | Capa           | Escribe / revisa |
| ---- | --------------------------- | --------------------------------------------------------------------------- | -------------- | ---------------- |
| 2.1  | Energía                     | Gasto, recarga con el tiempo y estado de cansancio, con tests               | Lógica         | Autor / Amigo    |
| 2.2  | Experiencia y niveles       | Curva de niveles y multiplicador de bienestar, con tests                    | Lógica         | Autor / Amigo    |
| 2.3  | Puntos de entrenamiento     | Barras por estadística (en cuartos) y extra al subir de nivel, con tests    | Lógica         | Autor / Amigo    |
| 2.4  | Estadísticas finales        | Cálculo con especie + nivel + lo entrenado, con tests                       | Lógica         | Autor / Amigo    |
| 2.5  | Movimientos                 | Datos de movimientos, aprender por nivel y elegir cuál olvidar              | Lógica         | Autor / Amigo    |
| 2.6  | Evolución                   | Cuándo y cómo cambia de fase, con tests                                     | Lógica         | Autor / Amigo    |
| 2.7  | Diseño de los minijuegos    | Definir en papel los 5 y el de las bayas: mecánica, duración, puntuación    | Diseño         | Juntos           |
| 2.8  | Minijuegos                  | Los 5 y el de las bayas, jugables (se pueden repartir entre los dos)        | Interfaz       | Amigo / Autor    |
| 2.9  | WebP juvenil, adulta y mega | 9 diseños nuevos con sus ánimos                                             | Interfaz       | Amigo / Autor    |
| 2.10 | Pantallas de progreso       | Energía y cansancio, nivel, aprender movimiento, animación de evolución     | Interfaz       | Amigo / Autor    |
| 2.11 | Unirlo todo                 | Ampliar `useGame` con todo lo nuevo                                         | Las dos        | Juntos           |
| 2.12 | Probar y equilibrar         | Jugar y ajustar los números (desgaste, energía, experiencia)                | —              | Juntos           |
| 2.13 | Comida limitada             | Bayas contadas, cesta diaria de Oak y bayas especiales (#83, apartado 5.16) | Las dos        | Por decidir      |
| 2.14 | Service worker              | Abrir sin internet (#48). Antes era la 5.1                                  | Interfaz / PWA | Amigo / Autor    |

#### Fase 3 — Combatir

| #    | Parte                           | Qué es                                                                                   | Capa           | Escribe / revisa                       |
| ---- | ------------------------------- | ---------------------------------------------------------------------------------------- | -------------- | -------------------------------------- |
| 3.1  | Generador aleatorio con semilla | `rng.ts`: mismo resultado con la misma semilla, con tests                                | Lógica         | Autor / Amigo                          |
| 3.2  | Motor de combate                | Turnos, daño, tipos, precisión, críticos y efectos. **La lógica más compleja del juego** | Lógica         | Autor / Amigo (recomendable en pareja) |
| 3.3  | IA del rival                    | Cómo elige movimiento la máquina                                                         | Lógica         | Autor / Amigo                          |
| 3.4  | Rivales de la máquina           | Datos de los rivales y cómo se elige uno de nivel parecido                               | Lógica (datos) | Autor / Amigo                          |
| 3.5  | Pantalla de combate             | Criaturas enfrentadas, barras de vida, elegir movimiento, registro de turnos             | Interfaz       | Amigo / Autor                          |
| 3.6  | Animaciones de combate          | Ataques, daño recibido, victoria y derrota                                               | Interfaz       | Amigo / Autor                          |
| 3.7  | Unirlo todo                     | Conectar la pantalla con el motor                                                        | Las dos        | Juntos                                 |
| 3.8  | Probar y equilibrar             | Ajustar daño, tipos y estadísticas                                                       | —              | Juntos                                 |
| 3.9  | Menú de la casa                 | El botón de la casa y sus apartados. Solo salen los que ya funcionan (#99)               | Interfaz       | Por decidir                            |
| 3.10 | Una segunda criatura            | «Mis Pokémon» y cambiar de una a otra (#82, apartado 5.17). **Antes de la Fase 4**       | Las dos        | Por decidir                            |

#### Fase 4 — Jugar con amigos (Supabase)

| #    | Parte                          | Qué es                                                             | Capa            | Escribe / revisa |
| ---- | ------------------------------ | ------------------------------------------------------------------ | --------------- | ---------------- |
| 4.1  | Proyecto Supabase y cuentas    | Crear el proyecto y configurar Auth                                | Backend         | Autor / Amigo    |
| 4.2  | Tablas                         | Migraciones SQL de todas las tablas del apartado 7                 | Backend         | Autor / Amigo    |
| 4.3  | Seguridad (RLS)                | Políticas: cada uno lo suyo; leer la criatura de los amigos        | Backend         | Autor / Amigo    |
| 4.4  | Edge Functions                 | Acciones del juego en el servidor reutilizando `src/game/`         | Backend         | Autor / Amigo    |
| 4.5  | Guardado en la nube            | `supabaseRepository` y subir la lista de acciones (7.3)            | Backend / datos | Autor / Amigo    |
| 4.6  | Amigos (servidor)              | Invitar con código o enlace, y aceptar (5.11)                      | Backend         | Autor / Amigo    |
| 4.7  | Combates asíncronos (servidor) | El servidor resuelve el combate con el motor y guarda el resultado | Backend         | Autor / Amigo    |
| 4.8  | Pantallas de cuenta            | Registro, inicio de sesión, perfil                                 | Interfaz        | Amigo / Autor    |
| 4.9  | Pantallas de amigos            | Lista, invitaciones, ver la criatura de un amigo                   | Interfaz        | Amigo / Autor    |
| 4.10 | Pantallas de retos             | Retar, historial de combates y resultados                          | Interfaz        | Amigo / Autor    |
| 4.11 | Probar entre los dos           | Combates reales entre vuestras criaturas                           | —               | Juntos           |

> Esta fase es casi toda backend: con el principio actual, el autor carga con mucho más trabajo. Valorar repartir alguna parte de backend al amigo o hacerlas en pareja.

#### Fase 5 — Extras

| #   | Parte                              | Qué es                                                     | Capa     | Escribe / revisa |
| --- | ---------------------------------- | ---------------------------------------------------------- | -------- | ---------------- |
| 5.2 | Notificaciones (servidor)          | Enviar avisos: "tu criatura tiene hambre", "te han retado" | Backend  | Autor / Amigo    |
| 5.3 | Notificaciones (interfaz)          | Pedir permiso y gestionar los avisos en el móvil           | Interfaz | Amigo / Autor    |
| 5.4 | Combates en tiempo real (servidor) | Canales de Supabase Realtime, turnos y desconexiones       | Backend  | Autor / Amigo    |
| 5.5 | Combates en tiempo real (interfaz) | Esperando rival, turno a turno, tiempo para elegir         | Interfaz | Amigo / Autor    |
| 5.6 | Probar entre los dos               | Retos en directo                                           | —        | Juntos           |

La 5.1 (service worker) se adelantó y ahora es la 2.14. Las demás conservan su número.

#### Fase 6 — Mejoras

Lo que hace el juego más bonito o más completo, pero **sin lo que el juego avanza igual**.

- **Por qué existe:** las ideas de diseño frenaban los minijuegos, las evoluciones y los combates. Aquí no se olvidan y no estorban.
- **Primero, lo que hace avanzar el juego** (Fases 2 a 5). La Fase 6 se hace en ratos libres o mientras uno espera al otro. No hay que terminar las demás para empezarla, ni terminarla para seguir.
- **Las ideas y mejoras nuevas se apuntan aquí,** en su _issue_, con la etiqueta `fase-6` y el número siguiente. Un fallo que impida jugar no es una mejora: se arregla cuando sale.

| #   | Parte                        | Qué es                                                   | Depende de                      |
| --- | ---------------------------- | -------------------------------------------------------- | ------------------------------- |
| 6.1 | Separar el nombre y el nivel | Más espacio entre los dos en el cuadro de la casa (#141) | —                               |
| 6.2 | Segunda colina de la intro   | Que se note que el huevo la sube (#149)                  | —                               |
| 6.3 | Fondos con vida              | Nubes, agua, flores y lava que se mueven (#150)          | —                               |
| 6.4 | La casa más viva             | Que la criatura ande y deje pis y cacas (#148)           | Dibujos nuevos para andar       |
| 6.5 | Música y sonidos             | Música de fondo y el sonido de cada paisaje (#94)        | Arreglar el sonido en el iPhone |
| 6.6 | Paisajes para coleccionar    | Fondos nuevos que se consiguen jugando (#98)             | 6.3 y 3.9                       |
| 6.7 | Lluvia y estaciones          | Lluvia, nieve, hojas y pétalos en los fondos (#152)      | 6.3                             |
| 6.8 | Vitrina de recuerdos         | Los recuerdos de la criatura (#95, apartado 5.15)        | 2.6, 2.8 y 3.9                  |
| 6.9 | Rayas de película antigua    | Efecto de cine antiguo, por decidir dónde (#120)         | —                               |

## 9. Trabajo en equipo [Propuesta]

- **`AGENTS.md`:** reglas comunes para las IA y las personas del equipo (arquitectura, estilo, Git, tests). `CLAUDE.md` solo lo importa, para que haya una única fuente de reglas.
- **`PROJECT_STRUCTURE.md`:** mapa de carpetas y archivos con su propósito, para que las IA no exploren todo el repositorio y gasten menos tokens. Se actualiza en el mismo PR que crea, mueve o borra archivos.
- **Identificadores en inglés** y **textos visibles en español** con ortografía correcta.

- **GitHub:** repositorio compartido con la rama `main` protegida.
- **Ramas:** `feat/...`, `fix/...`, `chore/...`.
- **Commits:** formato _Conventional Commits_ (`feat: añade energía`).
- **Pull requests:** obligatorios, con 1 revisión del otro y el CI en verde.
- **CI (GitHub Actions):** lint, comprobación de tipos y tests en cada PR.
- **Calidad:** oxlint (el linter que trae la plantilla de Vite) + Prettier con la misma configuración para los dos; tests con Vitest para `src/game/`.
- **Despliegue:** Cloudflare Workers (Workers Builds), con despliegue automático de `main` a producción y una URL de previsualización pública para cada PR (`workers_dev` y `preview_urls` en `true` de momento; ver apartado 10).
- **Fallos e ideas:** _issues_ de GitHub con etiquetas (`bug`, `idea`, `equilibrio`).
- **Reparto: cada uno trabaja en la capa que menos domina, para aprender.** El autor es de frontend y el amigo de backend.
  - **Escribe** quien menos domina esa parte; **revisa** quien más la domina, explicando el porqué.
  - El autor escribe el código a mano; el amigo trabaja con IA. Quien abre un PR responde de cada línea, aunque la haya escrito la IA.
  - Se reparte **por partes** dentro de cada fase (ver apartado 8.1).

  **Fase 0 — Preparar el proyecto (cerrada):**

  | Tarea                                                             | Escribe                                                                     | Revisa |
  | ----------------------------------------------------------------- | --------------------------------------------------------------------------- | ------ |
  | Repositorio, colaborador y proteger `main`                        | Autor                                                                       | —      |
  | Vite + React + TypeScript + Tailwind, oxlint, Prettier y carpetas | Autor                                                                       | Amigo  |
  | Vitest + CI con GitHub Actions                                    | Autor                                                                       | Amigo  |
  | Despliegue con URL de previsualización por PR                     | Amigo                                                                       | Autor  |
  | Manifest de la PWA e iconos                                       | **Al final de la Fase 1**, cuando estén decididos el nombre y las criaturas | —      |

  **Fases 1 a 5:** propuesta en el apartado 8.1, pendiente de decidir entre los dos.

## 10. Pendiente de decidir

**Por el equipo:**

1. Nombre definitivo del juego (temporal: **EggPocket**, repositorio `egg-pocket`).
2. Repartir las partes de las fases 1 a 5 (apartado 8.1), empezando por quién escribe el contrato de tipos (1.1) y las criaturas en WebP (1.6).
3. Diseñar los 5 minijuegos (uno por estadística y uno general) y el de las bayas (#23).
4. Los movimientos (#21) y los números del estado de forma (5.5).
5. **Repositorio público o privado** (despliegue ya decidido en Cloudflare Workers):

   |                                     | Privado                                            | Público                              |
   | ----------------------------------- | -------------------------------------------------- | ------------------------------------ |
   | Despliegue gratuito                 | Solo Cloudflare Workers (sin comprobar)            | Vercel, Netlify o Cloudflare Workers |
   | Quién ve el código                  | Solo el equipo                                     | Cualquiera                           |
   | Riesgo con contenido de franquicias | Bajo                                               | Alto (retiradas por DMCA)            |
   | Portafolio                          | Hay que hacerlo público después o enseñarlo aparte | Directo                              |
   - **Vercel (gratuito):** solo despliega los commits del propietario del proyecto en Vercel. Con repositorio privado no sirve para dos personas.
   - **Netlify (gratuito):** en repositorios privados, las personas que abren PR cuentan como usuarios de pago. Condiciones confusas.
   - **Cloudflare Workers (gratuito):** funciona con repositorio público (comprobado en el PR #54), con URL de previsualización por PR mediante Workers Builds (límite del plan gratuito: 3.000 minutos de compilación al mes y 1 compilación a la vez). Con repositorio privado y con dos personas trabajando: sin comprobar; hacer la prueba antes de decidir.
   - **Prueba si se pasa a privado (unos 10 minutos):** con el repositorio en privado conectado a Cloudflare Workers Builds desde la cuenta del amigo, el autor abre un PR desde una rama; si aparece la URL de previsualización con el build en verde, funciona para los dos.
   - La visibilidad se puede cambiar en GitHub en cualquier momento. De privado a público es reversible; de público a privado no del todo (alguien puede haber copiado ya el código).
   - **Decisión actual de despliegue:** Cloudflare Workers (Workers Builds) con `workers_dev` y `preview_urls` en `true`, dejando públicas tanto la web desplegada como las URLs de previsualización de los PR de momento. Limitar quién juega se resuelve con las cuentas de Supabase (Fase 4).

**Para quien construya (ajustable sin cambiar el diseño):**

- Valores exactos de desgaste, energía, experiencia y estadísticas (se equilibran probando).
- Diseño visual de las pantallas.
