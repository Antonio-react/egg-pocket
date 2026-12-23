import type {
  CalculateMoodOptions,
  CareAction,
  CreaturePose,
  Mood,
  MoodBase,
  Needs,
  NeedsState,
  Timestamp,
} from './types.ts'

/** Valor mínimo posible de cada necesidad. */
export const MIN_NEED = 0

/** Valor máximo posible de cada necesidad. */
export const MAX_NEED = 100

/** Umbral por debajo del cual una necesidad se considera baja (triste o sucia, multiplicador ×0). */
export const LOW_NEED_THRESHOLD = 25

/** Umbral de higiene por debajo del cual la interfaz muestra un aviso visual suave de suciedad. */
export const HYGIENE_WARNING_THRESHOLD = 50

/** Umbral por encima del cual todas las necesidades indican bienestar alto (contenta, multiplicador ×1,5). */
export const HIGH_NEED_THRESHOLD = 70

/** Valores iniciales de las necesidades al eclosionar el huevo. */
export const INITIAL_NEEDS: Readonly<Needs> = {
  satiety: 75,
  hygiene: 49,
  happiness: 100,
}

/** Puntos que baja cada necesidad por cada hora real transcurrida. */
export const NEED_DECAY_PER_HOUR: Readonly<Needs> = {
  satiety: 6,
  hygiene: 4,
  happiness: 5,
}

const MINUTE_MS = 60 * 1000
const HOUR_MS = 60 * MINUTE_MS

/** Milisegundos necesarios para perder 1 punto completo en cada necesidad. */
export const NEED_DECAY_INTERVAL_MS: Readonly<Needs> = {
  satiety: HOUR_MS / NEED_DECAY_PER_HOUR.satiety,
  hygiene: HOUR_MS / NEED_DECAY_PER_HOUR.hygiene,
  happiness: HOUR_MS / NEED_DECAY_PER_HOUR.happiness,
}

/** Puntos de saciedad que recupera la acción «Comer». */
export const FEED_SATIETY_GAIN = 30

/** Puntos de felicidad que recupera la acción «Mimar». */
export const PET_HAPPINESS_GAIN = 24

/** Tiempo de espera obligatorio entre mimos (30 minutos en milisegundos). */
export const PET_COOLDOWN_MS = 30 * MINUTE_MS

function clampNeed(value: number): number {
  return Math.min(MAX_NEED, Math.max(MIN_NEED, Math.trunc(value)))
}

function decayNeed(
  value: number,
  updatedAt: Timestamp,
  intervalMs: number,
  now: Timestamp,
): { current: number; pointsLost: number } {
  const base = clampNeed(value)
  const elapsedMs = now - updatedAt

  if (elapsedMs <= 0 || base <= MIN_NEED) {
    return { current: base, pointsLost: 0 }
  }

  if (elapsedMs >= base * intervalMs) {
    return { current: MIN_NEED, pointsLost: base }
  }

  const pointsLost = Math.floor(elapsedMs / intervalMs)
  return {
    current: clampNeed(base - pointsLost),
    pointsLost,
  }
}

function applyNeedGain(
  value: number,
  updatedAt: Timestamp,
  intervalMs: number,
  gain: number,
  now: Timestamp,
): { value: number; updatedAt: Timestamp } | null {
  const { current, pointsLost } = decayNeed(value, updatedAt, intervalMs, now)

  if (current >= MAX_NEED) {
    return null
  }

  const nextValue = clampNeed(current + gain)
  const nextUpdatedAt =
    current === MIN_NEED || nextValue === MAX_NEED
      ? Math.max(updatedAt, now)
      : updatedAt + pointsLost * intervalMs

  return {
    value: nextValue,
    updatedAt: nextUpdatedAt,
  }
}

/**
 * Crea el estado inicial de necesidades al eclosionar el huevo
 * (saciedad 75, higiene 49 y felicidad 100, con marcas independientes en `now`).
 */
export function createInitialNeeds(now: Timestamp): NeedsState {
  return {
    ...INITIAL_NEEDS,
    satietyUpdatedAt: now,
    hygieneUpdatedAt: now,
    happinessUpdatedAt: now,
    lastPettedAt: null,
  }
}

/**
 * Calcula los valores actuales de las tres necesidades en `now` aplicando el desgaste
 * acumulado desde la marca de tiempo de cada una, en enteros acotados entre 0 y 100.
 */
export function getCurrentNeeds(state: NeedsState, now: Timestamp): Needs {
  return {
    satiety: decayNeed(
      state.satiety,
      state.satietyUpdatedAt,
      NEED_DECAY_INTERVAL_MS.satiety,
      now,
    ).current,
    hygiene: decayNeed(
      state.hygiene,
      state.hygieneUpdatedAt,
      NEED_DECAY_INTERVAL_MS.hygiene,
      now,
    ).current,
    happiness: decayNeed(
      state.happiness,
      state.happinessUpdatedAt,
      NEED_DECAY_INTERVAL_MS.happiness,
      now,
    ).current,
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

/**
 * Da de comer a la criatura (+30 de saciedad, máximo 100), sin tocar las otras necesidades.
 * Si la saciedad actual ya está en 100, devuelve el estado sin cambios.
 */
export function feed(state: NeedsState, now: Timestamp): NeedsState {
  const updated = applyNeedGain(
    state.satiety,
    state.satietyUpdatedAt,
    NEED_DECAY_INTERVAL_MS.satiety,
    FEED_SATIETY_GAIN,
    now,
  )

  if (updated === null) {
    return state
  }

  return {
    ...state,
    satiety: updated.value,
    satietyUpdatedAt: updated.updatedAt,
  }
}

/**
 * Limpia a la criatura (higiene a 100), sin tocar las otras necesidades.
 * Si la higiene actual ya está en 100, devuelve el estado sin cambios.
 */
export function clean(state: NeedsState, now: Timestamp): NeedsState {
  const updated = applyNeedGain(
    state.hygiene,
    state.hygieneUpdatedAt,
    NEED_DECAY_INTERVAL_MS.hygiene,
    MAX_NEED,
    now,
  )

  if (updated === null) {
    return state
  }

  return {
    ...state,
    hygiene: updated.value,
    hygieneUpdatedAt: updated.updatedAt,
  }
}

/**
 * Mima a la criatura (+24 de felicidad, máximo 100), sin tocar las otras necesidades.
 * Si está en enfriamiento (30 minutos) o la felicidad actual ya está en 100, devuelve el estado sin cambios.
 */
export function pet(state: NeedsState, now: Timestamp): NeedsState {
  if (!canPet(state, now)) {
    return state
  }

  const updated = applyNeedGain(
    state.happiness,
    state.happinessUpdatedAt,
    NEED_DECAY_INTERVAL_MS.happiness,
    PET_HAPPINESS_GAIN,
    now,
  )

  if (updated === null) {
    return state
  }

  return {
    ...state,
    happiness: updated.value,
    happinessUpdatedAt: updated.updatedAt,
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
 * Calcula el estado de ánimo compuesto a partir de las necesidades y las opciones de sueño.
 * Combina bienestar base (`happy` | `normal` | `sad`) con los indicadores simultáneos de
 * suciedad, hambre, infelicidad, sueño y ojo entreabierto.
 */
export function calculateMood(
  needs: Needs,
  options: CalculateMoodOptions = {},
): Mood {
  const dirty = needs.hygiene < LOW_NEED_THRESHOLD
  const hungry = needs.satiety < LOW_NEED_THRESHOLD
  const unhappy = needs.happiness < LOW_NEED_THRESHOLD

  let base: MoodBase = 'normal'
  if (hungry || unhappy) {
    base = 'sad'
  } else if (
    !dirty &&
    needs.satiety > HIGH_NEED_THRESHOLD &&
    needs.hygiene > HIGH_NEED_THRESHOLD &&
    needs.happiness > HIGH_NEED_THRESHOLD
  ) {
    base = 'happy'
  }

  const exhausted = options.energy !== undefined && options.energy <= 0
  const sleeping =
    exhausted || (Boolean(options.isNight) && !options.awakeAtNight)
  const peeking = sleeping && Boolean(options.peeking)

  return {
    base,
    dirty,
    hungry,
    unhappy,
    sleeping,
    peeking,
  }
}

/** Traduce un ánimo compuesto a una de las 11 poses visuales disponibles de la criatura. */
export function getCreaturePose(mood: Mood): CreaturePose {
  if (mood.sleeping) {
    if (mood.peeking) {
      return mood.dirty ? 'peeking-dirty' : 'peeking'
    }
    return mood.dirty ? 'sleeping-dirty' : 'sleeping'
  }

  if (mood.unhappy) {
    return mood.dirty ? 'sad-dirty' : 'sad'
  }

  if (mood.hungry) {
    return mood.dirty ? 'hungry-dirty' : 'hungry'
  }

  if (mood.dirty) {
    return 'dirty'
  }

  return mood.base
}

/**
 * Indica si junto a la criatura siguen los restos de su cáscara: desde que nace
 * hasta que se la limpia por primera vez. La higiene guardada solo cambia al
 * limpiar, y limpiar siempre la deja en 100, así que mientras siga siendo la del
 * nacimiento es que nunca se la ha limpiado (el desgaste se calcula al leer).
 */
export function hasEggshellBits(state: NeedsState): boolean {
  return state.hygiene === INITIAL_NEEDS.hygiene
}

/** Devuelve las necesidades que están bajas, en orden: saciedad, higiene y felicidad. */
export function getLowNeeds(needs: Needs): (keyof Needs)[] {
  const low: (keyof Needs)[] = []

  if (needs.satiety < LOW_NEED_THRESHOLD) {
    low.push('satiety')
  }
  if (needs.hygiene < LOW_NEED_THRESHOLD) {
    low.push('hygiene')
  }
  if (needs.happiness < LOW_NEED_THRESHOLD) {
    low.push('happiness')
  }

  return low
}
