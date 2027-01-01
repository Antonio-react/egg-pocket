/** Marca de tiempo en milisegundos desde época Unix (equivalente a `Date.now()`). */
export type Timestamp = number

/** Tipo elemental de una criatura o movimiento (planta > agua > fuego > planta). */
export type ElementType = 'plant' | 'fire' | 'water'

/** Identificador único de cada una de las 3 especies iniciales. */
export type SpeciesId = 'bulbasaur' | 'charmander' | 'squirtle'

/** Fase evolutiva de la criatura: 1 (bebé), 2 (juvenil), 3 (adulta), 4 (mega). */
export type Stage = 1 | 2 | 3 | 4

/** Momento del día para el paisaje de la criatura y el ciclo de sueño nocturno. */
export type TimeOfDay = 'day' | 'afternoon' | 'night'

/** Identificadores de las 8 fases discretas de la luna. */
export type MoonPhaseId =
  | 'new'
  | 'waxing-crescent'
  | 'first-quarter'
  | 'waxing-gibbous'
  | 'full'
  | 'waning-gibbous'
  | 'last-quarter'
  | 'waning-crescent'

/** Fase lunar calculada a partir de una fecha concreta. */
export interface MoonPhase {
  id: MoonPhaseId
  /** Nombre visible en español (p. ej. «Cuarto creciente»). */
  label: string
  /** Índice discreto de la fase (0 = nueva … 4 = llena … 7 = menguante). */
  phaseIndex: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7
  /** Ángulo entero del ciclo lunar en grados (0–359): 0 = nueva, 180 = llena. */
  phaseDeg: number
  /** Porcentaje entero iluminado (0–100). */
  illuminationPercent: number
  /** `true` mientras crece (lado derecho iluminado en el hemisferio norte); `false` al menguar. */
  waxing: boolean
}

/** Pose visual (dibujo WebP) de la criatura según su estado combinado. */
export type CreaturePose =
  | 'happy'
  | 'normal'
  | 'sad'
  | 'hungry'
  | 'dirty'
  | 'sad-dirty'
  | 'hungry-dirty'
  | 'sleeping'
  | 'sleeping-dirty'
  | 'peeking'
  | 'peeking-dirty'

/** Estado base de bienestar de la criatura. */
export type MoodBase = 'happy' | 'normal' | 'sad'

/**
 * Estado de ánimo compuesto calculado de la criatura (no se guarda en base de datos):
 * combina bienestar base, suciedad, hambre, tristeza y sueño.
 */
export interface Mood {
  /** Estado base de bienestar: feliz (>70 todas), normal, o triste (saciedad o felicidad <25). */
  base: MoodBase
  /** Higiene < 25: se ve sucia (combinable con triste y/o dormida). */
  dirty: boolean
  /** Saciedad < 25: muestra el bocadillo con manzana. */
  hungry: boolean
  /** Felicidad < 25: se ve triste si está despierta; dormida no se nota. */
  unhappy: boolean
  /** Duerme (por ser de noche sin despertar o por energía <= 0). */
  sleeping: boolean
  /** Está dormida abriendo un ojo al tocarla. */
  peeking: boolean
}

/** Opciones adicionales al calcular el estado de ánimo de la criatura. */
export interface CalculateMoodOptions {
  /** Energía actual (si <= 0, duerme incluso de día y no puede quedarse despierta). */
  energy?: number
  /** `true` si es de noche según el horario del juego. */
  isNight?: boolean
  /** `true` si el jugador la ha despertado de noche (solo aplica si energy > 0 o no se indica). */
  awakeAtNight?: boolean
  /** `true` mientras abre un ojo al tocarla dormida (solo aplica si `sleeping` es `true`). */
  peeking?: boolean
}

/** Claves de las cuatro estadísticas: PS, Ataque, Defensa y Velocidad. */
export type StatKey = 'hp' | 'attack' | 'defense' | 'speed'

/** Valores enteros de las cuatro estadísticas (base, crecimiento por nivel o finales calculadas). */
export interface Stats {
  /** Puntos de salud (PS). */
  hp: number
  /** Ataque. */
  attack: number
  /** Defensa. */
  defense: number
  /** Velocidad. */
  speed: number
}

/** Lo entrenado en cada estadística, siempre en enteros para evitar errores de coma flotante. */
export interface TrainingPoints {
  hp: number
  attack: number
  defense: number
  speed: number
}

/** Datos fijos de una fase evolutiva concreta de una especie. */
export interface SpeciesStageInfo {
  /** Nombre visible de la criatura en esta fase (en español). */
  name: string
  /** Descripción breve del aspecto o concepto (en español). */
  description: string
  /** Nivel mínimo para alcanzar esta fase (1 bebé, 16 juvenil, 36 adulta, 70 mega). */
  minLevel: number
}

/** Definición estática de una especie (reside en `src/game/data/species.ts`). */
export interface Species {
  id: SpeciesId
  /** Nombre principal de la especie (en español). */
  name: string
  type: ElementType
  /** Descripción corta para elegir inicial (en español). */
  description: string
  /** Estadísticas base de la especie (enteros). */
  baseStats: Stats
  /** Crecimiento de estadísticas por nivel (enteros). */
  statGrowth: Stats
  /** Información de sus 4 fases evolutivas: 1 (bebé), 2 (juvenil), 3 (adulta), 4 (mega). */
  stages: Record<Stage, SpeciesStageInfo>
}

/** Estado del huevo antes de eclosionar. */
export interface EggState {
  /**
   * Marca de tiempo (ms) de eclosión con todos los premios de «Dar calor» ya restados.
   * El del último calor se gana poco a poco mientras arde el fuego: la cuenta real la da `getTimeUntilHatchMs`.
   */
  hatchAt: Timestamp
  /** Marca de tiempo (ms) del último uso de «Dar calor» (cada 10 min), o `null` si nunca se usó. */
  lastWarmedAt: Timestamp | null
}

/** Valores enteros de las tres necesidades de la criatura, de 0 a 100. */
export interface Needs {
  /** Saciedad (0–100). */
  satiety: number
  /** Higiene (0–100). */
  hygiene: number
  /** Felicidad (0–100). */
  happiness: number
}

/** Estado persistido de las necesidades (valores + marcas de tiempo por necesidad, sin temporizadores). */
export interface NeedsState extends Needs {
  /** Marca de tiempo (ms) de referencia para el desgaste de saciedad. */
  satietyUpdatedAt: Timestamp
  /** Marca de tiempo (ms) de referencia para el desgaste de higiene. */
  hygieneUpdatedAt: Timestamp
  /** Marca de tiempo (ms) de referencia para el desgaste de felicidad. */
  happinessUpdatedAt: Timestamp
  /** Marca de tiempo (ms) del último uso de «Mimar» (cada 30 min), o `null` si nunca se usó. */
  lastPettedAt: Timestamp | null
}

/** Acciones de cuidado disponibles sobre la criatura: comer, limpiar y mimar. */
export type CareAction = 'feed' | 'clean' | 'pet'

/** Estado persistido de la energía (valor entero 0–5 + marca de tiempo de recarga). */
export interface EnergyState {
  /** Puntos de energía guardados en `updatedAt` (entero de 0 a 5). */
  current: number
  /** Marca de tiempo (ms) de la última actualización de energía. */
  updatedAt: Timestamp
}

/** Identificador de movimiento (definidos en `src/game/data/moves.ts` a partir de la Fase 2). */
export type MoveId = string

/**
 * Estado persistido de la criatura del jugador.
 * No incluye datos derivados: las estadísticas finales y el ánimo se calculan al leer.
 */
export interface Creature {
  id: string
  speciesId: SpeciesId
  /** Apodo visible de la criatura (en español). */
  nickname: string
  /** Fase actual: 1 (bebé), 2 (juvenil), 3 (adulta) o 4 (mega). */
  stage: Stage
  /** Nivel actual (entero de 1 a 100). */
  level: number
  /** Experiencia acumulada en el nivel actual (entero >= 0). */
  xp: number
  /** Estado del huevo si todavía no ha eclosionado; `null` una vez eclosionada. */
  egg: EggState | null
  needs: NeedsState
  energy: EnergyState
  /** Barra de cada estadística en el nivel actual, en cuartos de punto de experiencia. */
  trainingXp: TrainingPoints
  /** Extra ganado al subir de nivel (1 punto = `TRAINING_UNITS_PER_POINT` unidades). */
  trainingPoints: TrainingPoints
  /** Identificadores de los movimientos aprendidos (máximo 4; vacía en Fase 1). */
  moveIds: MoveId[]
}

/** Datos guardados de una partida local, con versión para futuras migraciones. */
export interface SaveData {
  /** Versión del esquema de guardado (entero positivo, empieza en 1). */
  version: number
  /** Nombre del jugador, o `null` si Oak todavía no se lo ha preguntado. */
  playerName: string | null
  /** Marca de tiempo (ms) de la última visita, o `null` si es la primera. */
  lastVisitAt: Timestamp | null
  /** Criatura actual del jugador, o `null` si aún no ha elegido inicial. */
  creature: Creature | null
}
