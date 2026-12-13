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
