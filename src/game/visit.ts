import type { Timestamp } from './types.ts'

/** Tiempo mínimo sin entrar para que Oak salude al volver, en milisegundos. */
export const GREETING_AFTER_MS = 3 * 60 * 60 * 1000

/** Indica si Oak debe saludar al jugador en el instante `now`. */
export function shouldGreet(lastVisitAt: Timestamp, now: Timestamp): boolean {
  return now - lastVisitAt >= GREETING_AFTER_MS
}
