import { getLowNeeds } from './needs.ts'
import { isNightTime } from './timeOfDay.ts'
import type { Needs, Timestamp } from './types.ts'

/** Lo que sigue despierta tras el último toque antes de volver a dormirse. */
export const STAY_AWAKE_MS = 5 * 60 * 1000

/** Lo que dura el ojo abierto al tocarla dormida. */
export const PEEK_DURATION_MS = 2000

/** Indica si toca dormir: de noche o sin energía. */
export function isSleepTime(now: Timestamp, energy: number): boolean {
  return isNightTime(now) || energy <= 0
}

/** Se despierta si le queda energía o si necesita algo (alguna necesidad por debajo de 25). */
export function canWakeUp(needs: Needs, energy: number): boolean {
  return energy > 0 || getLowNeeds(needs).length > 0
}

/**
 * Indica si está dormida en el instante `now`. `awakeUntil` es hasta cuándo sigue
 * despierta tras el último toque (`null` si nadie la ha despertado).
 */
export function isAsleep(
  now: Timestamp,
  energy: number,
  awakeUntil: Timestamp | null,
): boolean {
  const keptAwake = awakeUntil !== null && now < awakeUntil
  return isSleepTime(now, energy) && !keptAwake
}

export interface TouchInput {
  now: Timestamp
  needs: Needs
  energy: number
  awakeUntil: Timestamp | null
}

export interface TouchResult {
  /** Hasta cuándo tiene un ojo abierto, o `null` si no lo abre. */
  peekUntil: Timestamp | null
  /** Hasta cuándo sigue despierta, o `null` si no hace falta (de día) o sigue durmiendo. */
  awakeUntil: Timestamp | null
}

/**
 * Qué pasa al tocarla (o al pulsar un botón de cuidar). Dormida: abre un ojo y,
 * si puede despertarse, se queda despierta 5 minutos después. Despierta en hora
 * de dormir: reinicia esos 5 minutos. Fuera de la hora de dormir no cambia nada.
 */
export function touchCreature({
  now,
  needs,
  energy,
  awakeUntil,
}: TouchInput): TouchResult {
  if (!isSleepTime(now, energy)) {
    return { peekUntil: null, awakeUntil: null }
  }

  if (!isAsleep(now, energy, awakeUntil)) {
    return { peekUntil: null, awakeUntil: now + STAY_AWAKE_MS }
  }

  const peekUntil = now + PEEK_DURATION_MS
  return {
    peekUntil,
    awakeUntil: canWakeUp(needs, energy) ? peekUntil + STAY_AWAKE_MS : null,
  }
}

export interface CareStartInput extends TouchInput {
  /** Hasta cuándo tiene ya un ojo abierto por un toque anterior, o `null`. */
  peekUntil: Timestamp | null
  /** Acaba de nacer en esta sesión: está despierta aunque sea de noche. */
  justHatched?: boolean
}

export interface CareStartPlan extends TouchResult {
  /** Cuándo empieza la animación del cuidado. */
  startAt: Timestamp
}

/**
 * Qué pasa al pulsar un cuidado (Comer, Limpiar o Mimar). Dormida: primero abre
 * un ojo, como al tocarla, y el cuidado empieza al acabar esos 2 segundos. Si ya
 * tenía el ojo abierto, espera a que termine. Despierta: empieza enseguida, también
 * la recién nacida, que no se duerme aunque sea de noche.
 * Los cuidados funcionan siempre: aunque no pueda quedarse despierta
 * (`awakeUntil` a `null`), se levanta para el cuidado y vuelve a dormirse al acabar.
 */
export function planCareStart({
  peekUntil,
  justHatched = false,
  ...touch
}: CareStartInput): CareStartPlan {
  if (justHatched) {
    return { startAt: touch.now, peekUntil: null, awakeUntil: null }
  }
  if (peekUntil !== null && touch.now < peekUntil) {
    return { startAt: peekUntil, peekUntil, awakeUntil: touch.awakeUntil }
  }

  const result = touchCreature(touch)
  return { ...result, startAt: result.peekUntil ?? touch.now }
}
