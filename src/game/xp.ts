import { HIGH_NEED_THRESHOLD, LOW_NEED_THRESHOLD } from './needs.ts'
import type { Creature, Needs } from './types.ts'

/** Nivel máximo de una criatura. */
export const MAX_LEVEL = 100

/** Nivel y experiencia que lleva dentro de ese nivel. */
export type LevelProgress = Pick<Creature, 'level' | 'xp'>

/** Por cuánto se multiplica la experiencia según lo cuidada que esté. */
export type WellbeingMultiplier = 0 | 1 | 1.5

function assertPoints(points: number): void {
  if (!Number.isInteger(points) || points < 0) {
    throw new RangeError(`Puntos no válidos: ${points}`)
  }
}

/** Experiencia para pasar del nivel `level` al siguiente, o `null` en el máximo. */
export function getXpToNextLevel(level: number): number | null {
  if (!Number.isInteger(level) || level < 1) {
    throw new RangeError(`Nivel no válido: ${level}`)
  }

  return level >= MAX_LEVEL ? null : 100 + 8 * level
}

/**
 * Multiplicador de una partida. La saciedad y la higiene cuentan como estaban al
 * empezar, porque jugar las baja; la felicidad, como queda al terminar, porque
 * jugar la anima.
 */
export function getWellbeingMultiplier(
  needsAtStart: Pick<Needs, 'satiety' | 'hygiene'>,
  happinessAtEnd: number,
): WellbeingMultiplier {
  if (happinessAtEnd < LOW_NEED_THRESHOLD) {
    return 0
  }

  const isWellCaredFor =
    needsAtStart.satiety > HIGH_NEED_THRESHOLD &&
    needsAtStart.hygiene > HIGH_NEED_THRESHOLD &&
    happinessAtEnd > HIGH_NEED_THRESHOLD

  return isWellCaredFor ? 1.5 : 1
}

/**
 * Experiencia que da una partida de `points` puntos. `isDouble` es para las 2
 * primeras del día. El medio punto que puede dejar el ×1,5 se redondea hacia arriba.
 */
export function calculateXpGain(
  points: number,
  multiplier: WellbeingMultiplier,
  isDouble: boolean,
): number {
  assertPoints(points)

  return Math.ceil(points * (isDouble ? 2 : 1) * multiplier)
}

/**
 * Suma experiencia y sube los niveles que toquen. Lo que sobra pasa al nivel
 * siguiente, menos en el máximo: ahí ya no hay nada que llenar.
 */
export function addXp(progress: LevelProgress, gain: number): LevelProgress {
  assertPoints(gain)

  let level = progress.level
  let xp = progress.xp + gain
  let cost = getXpToNextLevel(level)

  while (cost !== null && xp >= cost) {
    xp -= cost
    level += 1
    cost = getXpToNextLevel(level)
  }

  return { level, xp: cost === null ? 0 : xp }
}
