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

/** Momento en que se apaga el fuego del último calor, o `null` si nunca se le dio. */
function getFireOutAt(egg: EggState): Timestamp | null {
  return egg.lastWarmedAt === null ? null : egg.lastWarmedAt + WARM_COOLDOWN_MS
}

/**
 * Momento real de la eclosión. `hatchAt` ya lleva descontados todos los premios,
 * pero el del último calor solo vale cuando se apaga el fuego: si el huevo iba a
 * nacer antes, nace a su hora sin premio; si el premio lo deja antes del final del
 * fuego, nace al apagarse.
 */
export function getHatchAt(egg: EggState): Timestamp {
  const fireOutAt = getFireOutAt(egg)
  if (fireOutAt === null) return egg.hatchAt

  const withoutLastReward = egg.hatchAt + WARM_REDUCTION_MS
  return Math.min(withoutLastReward, Math.max(egg.hatchAt, fireOutAt))
}

/** Indica si el huevo ya ha eclosionado en el instante `now`. */
export function isHatched(egg: EggState, now: Timestamp): boolean {
  return now >= getHatchAt(egg)
}

/**
 * Milisegundos que faltan para que eclosione, tal como se enseñan: mientras arde
 * el fuego no se cuenta su premio, que se resta de golpe al apagarse. 0 si ya ha eclosionado.
 */
export function getTimeUntilHatchMs(egg: EggState, now: Timestamp): number {
  if (isHatched(egg, now)) return 0

  const fireOutAt = getFireOutAt(egg)
  const fireLit = fireOutAt !== null && now < fireOutAt
  const shownHatchAt = fireLit ? egg.hatchAt + WARM_REDUCTION_MS : egg.hatchAt
  return Math.max(0, shownHatchAt - now)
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
