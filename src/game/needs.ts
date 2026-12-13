import type { CareAction, Mood, Needs, NeedsState, Timestamp } from './types.ts'

/** Valor mínimo posible de cada necesidad. */
export const MIN_NEED = 0

/** Valor máximo posible de cada necesidad. */
export const MAX_NEED = 100

/** Umbral por debajo del cual una necesidad se considera baja (triste o sucia, multiplicador ×0). */
export const LOW_NEED_THRESHOLD = 25

/** Umbral por encima del cual todas las necesidades indican bienestar alto (contenta, multiplicador ×1,5). */
export const HIGH_NEED_THRESHOLD = 70

/** Puntos que baja cada necesidad por cada hora real transcurrida. */
export const NEED_DECAY_PER_HOUR: Readonly<Needs> = {
  satiety: 6,
  hygiene: 4,
  happiness: 5,
}

/** Puntos de saciedad que recupera la acción «Comer». */
export const FEED_SATIETY_GAIN = 30

/** Puntos de felicidad que recupera la acción «Mimar». */
export const PET_HAPPINESS_GAIN = 10

/** Tiempo de espera obligatorio entre mimos (30 minutos en milisegundos). */
export const PET_COOLDOWN_MS = 30 * 60 * 1000

const MS_PER_HOUR = 60 * 60 * 1000

function clampNeed(value: number): number {
  return Math.min(MAX_NEED, Math.max(MIN_NEED, Math.trunc(value)))
}

function decayNeed(
  value: number,
  ratePerHour: number,
  elapsedMs: number,
): number {
  const base = clampNeed(value)
  if (elapsedMs <= 0 || base <= MIN_NEED) {
    return base
  }

  // Evita desbordamientos de multiplicación cuando `elapsedMs` es muy grande.
  const maxUsefulMs = Math.ceil((base * MS_PER_HOUR) / ratePerHour)
  if (elapsedMs >= maxUsefulMs) {
    return MIN_NEED
  }

  const loss = Math.floor((elapsedMs * ratePerHour) / MS_PER_HOUR)
  return clampNeed(base - loss)
}

/** Crea el estado inicial de necesidades al eclosionar el huevo (todas al máximo). */
export function createInitialNeeds(now: Timestamp): NeedsState {
  return {
    satiety: MAX_NEED,
    hygiene: MAX_NEED,
    happiness: MAX_NEED,
    updatedAt: now,
    lastPettedAt: null,
  }
}

/**
 * Calcula los valores actuales de las tres necesidades en `now` aplicando el desgaste
 * acumulado desde `state.updatedAt`, en enteros acotados entre 0 y 100.
 */
export function getCurrentNeeds(state: NeedsState, now: Timestamp): Needs {
  const elapsedMs = Math.max(0, now - state.updatedAt)

  return {
    satiety: decayNeed(state.satiety, NEED_DECAY_PER_HOUR.satiety, elapsedMs),
    hygiene: decayNeed(state.hygiene, NEED_DECAY_PER_HOUR.hygiene, elapsedMs),
    happiness: decayNeed(
      state.happiness,
      NEED_DECAY_PER_HOUR.happiness,
      elapsedMs,
    ),
  }
}

/** Devuelve los milisegundos restantes para poder volver a mimar (0 si ya está disponible). */
export function getPetCooldownRemainingMs(
  state: NeedsState,
  now: Timestamp,
): number {
  if (state.lastPettedAt === null) {
    return 0
  }

  return Math.max(0, state.lastPettedAt + PET_COOLDOWN_MS - now)
}

/** Indica si la criatura puede recibir un mimo en el instante `now`. */
export function canPet(state: NeedsState, now: Timestamp): boolean {
  return getPetCooldownRemainingMs(state, now) === 0
}

/** Aplica el desgaste hasta `now` y da de comer a la criatura (+30 de saciedad, máximo 100). */
export function feed(state: NeedsState, now: Timestamp): NeedsState {
  const current = getCurrentNeeds(state, now)

  return {
    ...current,
    satiety: clampNeed(current.satiety + FEED_SATIETY_GAIN),
    updatedAt: Math.max(state.updatedAt, now),
    lastPettedAt: state.lastPettedAt,
  }
}

/** Aplica el desgaste hasta `now` y limpia a la criatura (higiene a 100). */
export function clean(state: NeedsState, now: Timestamp): NeedsState {
  const current = getCurrentNeeds(state, now)

  return {
    ...current,
    hygiene: MAX_NEED,
    updatedAt: Math.max(state.updatedAt, now),
    lastPettedAt: state.lastPettedAt,
  }
}

/**
 * Aplica el desgaste hasta `now` y mima a la criatura (+10 de felicidad, máximo 100).
 * Si todavía está en enfriamiento (30 minutos), devuelve el estado sin cambios.
 */
export function pet(state: NeedsState, now: Timestamp): NeedsState {
  if (!canPet(state, now)) {
    return state
  }

  const current = getCurrentNeeds(state, now)

  return {
    ...current,
    happiness: clampNeed(current.happiness + PET_HAPPINESS_GAIN),
    updatedAt: Math.max(state.updatedAt, now),
    lastPettedAt: now,
  }
}

/** Ejecuta una acción de cuidado (`feed`, `clean` o `pet`) sobre el estado de necesidades. */
export function applyCareAction(
  state: NeedsState,
  action: CareAction,
  now: Timestamp,
): NeedsState {
  switch (action) {
    case 'feed':
      return feed(state, now)
    case 'clean':
      return clean(state, now)
    case 'pet':
      return pet(state, now)
  }
}

/**
 * Calcula el estado de ánimo derivado a partir de las necesidades y, opcionalmente,
 * de la energía actual (prioridad: `sleeping` > `dirty` > `sad` > `happy` > `normal`).
 */
export function calculateMood(needs: Needs, energy?: number): Mood {
  if (energy !== undefined && energy <= 0) {
    return 'sleeping'
  }

  if (needs.hygiene < LOW_NEED_THRESHOLD) {
    return 'dirty'
  }

  if (
    needs.satiety < LOW_NEED_THRESHOLD ||
    needs.happiness < LOW_NEED_THRESHOLD
  ) {
    return 'sad'
  }

  if (
    needs.satiety > HIGH_NEED_THRESHOLD &&
    needs.hygiene > HIGH_NEED_THRESHOLD &&
    needs.happiness > HIGH_NEED_THRESHOLD
  ) {
    return 'happy'
  }

  return 'normal'
}
