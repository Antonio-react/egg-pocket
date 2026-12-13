import type { EggState, Timestamp } from './types.ts'

/** Tiempo que tarda un huevo en eclosionar, en milisegundos. */
export const HATCH_DURATION_MS = 60 * 60 * 1000

/** Crea un huevo nuevo que eclosiona `HATCH_DURATION_MS` después de `now`. */
export function createEgg(now: Timestamp): EggState {
  return {
    hatchAt: now + HATCH_DURATION_MS,
    lastWarmedAt: null,
  }
}

/** Indica si el huevo ya ha eclosionado en el instante `now`. */
export function isHatched(egg: EggState, now: Timestamp): boolean {
  return now >= egg.hatchAt
}

/** Tiempo que se adelanta la eclosión cada vez que se da calor, en milisegundos. */
export const WARM_REDUCTION_MS = 5 * 60 * 1000

/** Tiempo mínimo entre dos usos de «Dar calor», en milisegundos. */
export const WARM_COOLDOWN_MS = 10 * 60 * 1000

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
