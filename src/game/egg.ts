import type { EggState, Timestamp } from './types.ts'

/** Tiempo que tarda un huevo en eclosionar, en milisegundos. */
export const HATCH_DURATION_MS = 60 * 60 * 1000

/** Tiempo que se adelanta la eclosión cada vez que se da calor, en milisegundos. */
export const WARM_REDUCTION_MS = 5 * 60 * 1000

/** Tiempo mínimo entre dos usos de «Dar calor», en milisegundos. */
export const WARM_COOLDOWN_MS = 10 * 60 * 1000

/** Crea un huevo nuevo que eclosiona `HATCH_DURATION_MS` después de `now`. */
export function createEgg(now: Timestamp): EggState {
  return {
    hatchAt: now + HATCH_DURATION_MS,
    lastWarmedAt: null,
  }
}

/**
 * Parte del premio del último calor que todavía no se ha ganado en el instante `now`.
 * El premio se gana poco a poco mientras arde el fuego: a la mitad del fuego, la mitad.
 * Así la cuenta baja 1,5 veces más deprisa (en 10 minutos de fuego quita 15).
 */
function getPendingRewardMs(egg: EggState, now: Timestamp): number {
  if (egg.lastWarmedAt === null) return 0

  const burnedMs = Math.min(
    Math.max(now - egg.lastWarmedAt, 0),
    WARM_COOLDOWN_MS,
  )
  // Se redondea hacia abajo para no usar decimales: la cuenta nunca sube.
  const earnedMs = Math.floor((WARM_REDUCTION_MS * burnedMs) / WARM_COOLDOWN_MS)
  return WARM_REDUCTION_MS - earnedMs
}

/**
 * Milisegundos que faltan para que eclosione. `hatchAt` ya lleva descontados todos
 * los premios; se le suma lo que falta por ganar del último. Puede ser negativo.
 */
function getRemainingMs(egg: EggState, now: Timestamp): number {
  return egg.hatchAt + getPendingRewardMs(egg, now) - now
}

/** Indica si el huevo ya ha eclosionado en el instante `now`: cuando la cuenta llega a 0. */
export function isHatched(egg: EggState, now: Timestamp): boolean {
  return getRemainingMs(egg, now) <= 0
}

/**
 * Milisegundos que faltan para que eclosione, tal como se enseñan: mientras arde el
 * fuego bajan 1,5 veces más deprisa. 0 si ya ha eclosionado, nunca negativo.
 */
export function getTimeUntilHatchMs(egg: EggState, now: Timestamp): number {
  return Math.max(0, getRemainingMs(egg, now))
}

/** Devuelve los milisegundos que faltan para poder volver a dar calor (0 si ya se puede). */
export function getWarmCooldownRemainingMs(
  egg: EggState,
  now: Timestamp,
): number {
  if (egg.lastWarmedAt === null) return 0
  return Math.max(0, egg.lastWarmedAt + WARM_COOLDOWN_MS - now)
}

/** Indica si se puede dar calor al huevo en el instante `now`. */
export function canWarm(egg: EggState, now: Timestamp): boolean {
  if (isHatched(egg, now)) return false
  if (egg.lastWarmedAt === null) return true
  return now - egg.lastWarmedAt >= WARM_COOLDOWN_MS
}

/**
 * Da calor al huevo: adelanta la eclosión y anota cuándo se hizo.
 * Si no se puede (todavía no ha pasado la espera o el huevo ya ha eclosionado), devuelve el huevo sin cambios.
 */
export function warmEgg(egg: EggState, now: Timestamp): EggState {
  if (!canWarm(egg, now)) return egg
  return {
    ...egg,
    hatchAt: egg.hatchAt - WARM_REDUCTION_MS,
    lastWarmedAt: now,
  }
}
