/** Marca de tiempo en milisegundos desde época Unix (equivalente a `Date.now()`). */
export type Timestamp = number

/** Tipo elemental de una criatura o movimiento (planta > agua > fuego > planta). */
export type ElementType = 'plant' | 'fire' | 'water'

/** Identificador único de cada una de las 3 especies iniciales. */
export type SpeciesId = 'bulbasaur' | 'charmander' | 'squirtle'

/** Fase evolutiva de la criatura: 1 (bebé), 2 (juvenil), 3 (adulta). */
export type Stage = 1 | 2 | 3

/**
 * Estado de ánimo calculado de la criatura (no se guarda en base de datos):
 * contenta, normal, triste, sucia o dormida.
 */
export type Mood = 'happy' | 'normal' | 'sad' | 'dirty' | 'sleeping'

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

/**
 * Puntos de entrenamiento acumulados por estadística, guardados como enteros en cuartos
 * (1 punto = 4 unidades) para evitar errores de coma flotante.
 * Tope máximo: 50 puntos (200 cuartos) por estadística.
 */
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
  /** Nivel mínimo para alcanzar esta fase (1 bebé, 15 juvenil, 30 adulta). */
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
  /** Información de sus 3 fases evolutivas: 1 (bebé), 2 (juvenil), 3 (adulta). */
  stages: Record<Stage, SpeciesStageInfo>
}

/** Estado del huevo antes de eclosionar. */
export interface EggState {
  /** Marca de tiempo (ms) en la que el huevo puede eclosionar. */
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
  /** Fase actual: 1 (bebé), 2 (juvenil) o 3 (adulta). */
  stage: Stage
  /** Nivel actual (entero de 1 a 50). */
  level: number
  /** Experiencia acumulada en el nivel actual (entero >= 0). */
  xp: number
  /** Estado del huevo si todavía no ha eclosionado; `null` una vez eclosionada. */
  egg: EggState | null
  needs: NeedsState
  energy: EnergyState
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
