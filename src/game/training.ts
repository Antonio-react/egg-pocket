import type { Creature, StatKey, TrainingPoints } from './types.ts'
import { addXp, getXpToNextLevel, MAX_LEVEL } from './xp.ts'
import type { LevelProgress } from './xp.ts'

/** Puntos extra que puede dar entrenar una estadística al llegar al nivel 100. */
export const MAX_STAT_EXTRA = 24

/** Puntos extra que puede dar entrenar entre las cuatro al llegar al nivel 100. */
export const MAX_TOTAL_EXTRA = 48

const LEVEL_UPS = MAX_LEVEL - 1

/**
 * Unidades en las que se guarda 1 punto extra. En cada nivel se gana solo una parte
 * de un punto: con un múltiplo de los 99 niveles, esa parte es un número entero.
 */
export const TRAINING_UNITS_PER_POINT = 100 * LEVEL_UPS

const MAX_STAT_UNITS_PER_LEVEL =
  (MAX_STAT_EXTRA * TRAINING_UNITS_PER_POINT) / LEVEL_UPS
const MAX_TOTAL_UNITS_PER_LEVEL =
  (MAX_TOTAL_EXTRA * TRAINING_UNITS_PER_POINT) / LEVEL_UPS

/** Las barras se guardan en cuartos: el general da a cada una la cuarta parte. */
const QUARTERS = 4

const STAT_KEYS: readonly StatKey[] = ['hp', 'attack', 'defense', 'speed']

/** Qué entrena una partida: una estadística, las cuatro o ninguna (los combates). */
export type TrainingTarget = StatKey | 'general' | 'none'

/** Lo que cambia en la criatura al ganar experiencia. */
export type TrainingProgress = LevelProgress &
  Pick<Creature, 'trainingXp' | 'trainingPoints'>

function mapStats(getValue: (stat: StatKey) => number): TrainingPoints {
  return {
    hp: getValue('hp'),
    attack: getValue('attack'),
    defense: getValue('defense'),
    speed: getValue('speed'),
  }
}

/** Las cuatro estadísticas a cero. */
export function createEmptyTraining(): TrainingPoints {
  return mapStats(() => 0)
}

/** Cuartos de experiencia que una partida de `gain` puntos da a esa barra. */
function getBarGain(
  stat: StatKey,
  gain: number,
  target: TrainingTarget,
): number {
  if (target === 'general') return gain
  return target === stat ? gain * QUARTERS : 0
}

/**
 * Extra que dan las barras al completar un nivel que cuesta `cost`, en unidades
 * (`TRAINING_UNITS_PER_POINT`). Con la mitad del nivel en una estadística se llega a
 * su máximo; lo que pasa de ahí se reparte entre las otras tres.
 */
export function getLevelExtra(
  trainingXp: TrainingPoints,
  cost: number,
): TrainingPoints {
  // Con un coste de 0 y las barras a cero se dividiría entre 0 y saldría `NaN`.
  if (!Number.isInteger(cost) || cost < 1) {
    throw new RangeError(`Coste de nivel no válido: ${cost}`)
  }

  const trained = STAT_KEYS.reduce((sum, stat) => sum + trainingXp[stat], 0)
  // La última partida puede pasarse de lo que costaba el nivel: el total no sube más.
  const whole = Math.max(cost * QUARTERS, trained)
  const earned = mapStats((stat) =>
    Math.floor((MAX_TOTAL_UNITS_PER_LEVEL * trainingXp[stat]) / whole),
  )
  // Solo puede pasarse una: el máximo es la mitad del total.
  const overflow = STAT_KEYS.reduce(
    (sum, stat) => sum + Math.max(0, earned[stat] - MAX_STAT_UNITS_PER_LEVEL),
    0,
  )
  const share = Math.floor(overflow / (STAT_KEYS.length - 1))

  return mapStats((stat) =>
    Math.min(MAX_STAT_UNITS_PER_LEVEL, earned[stat] + share),
  )
}

/**
 * Suma la experiencia de una partida a la barra total y a las de estadística. Al
 * subir de nivel, esas cuatro dan su extra y vuelven a cero. En el nivel 100 ya no
 * se acumula nada.
 */
export function addGameXp(
  progress: TrainingProgress,
  gain: number,
  target: TrainingTarget,
): TrainingProgress {
  const { level, xp } = addXp(progress, gain)
  const cost = getXpToNextLevel(progress.level)
  const { trainingPoints } = progress

  if (cost === null) {
    return { level, xp, trainingXp: createEmptyTraining(), trainingPoints }
  }

  const trainingXp = mapStats(
    (stat) => progress.trainingXp[stat] + getBarGain(stat, gain, target),
  )

  if (level === progress.level) {
    return { level, xp, trainingXp, trainingPoints }
  }

  const extra = getLevelExtra(trainingXp, cost)
  return {
    level,
    xp,
    trainingXp: createEmptyTraining(),
    trainingPoints: mapStats((stat) => trainingPoints[stat] + extra[stat]),
  }
}
