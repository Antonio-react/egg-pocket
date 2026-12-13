import { describe, expect, it } from 'vitest'
import type { Needs, NeedsState } from './types.ts'
import {
  FEED_SATIETY_GAIN,
  HIGH_NEED_THRESHOLD,
  LOW_NEED_THRESHOLD,
  MAX_NEED,
  MIN_NEED,
  NEED_DECAY_PER_HOUR,
  PET_COOLDOWN_MS,
  PET_HAPPINESS_GAIN,
  applyCareAction,
  calculateMood,
  canPet,
  clean,
  createInitialNeeds,
  feed,
  getCurrentNeeds,
  getPetCooldownRemainingMs,
  pet,
} from './needs.ts'

const MINUTE_MS = 60 * 1000
const HOUR_MS = 60 * MINUTE_MS
const BASE_TIME = 1_700_000_000_000

function makeNeedsState(overrides: Partial<NeedsState> = {}): NeedsState {
  return {
    satiety: 100,
    hygiene: 100,
    happiness: 100,
    updatedAt: BASE_TIME,
    lastPettedAt: null,
    ...overrides,
  }
}

function makeNeeds(overrides: Partial<Needs> = {}): Needs {
  return {
    satiety: 100,
    hygiene: 100,
    happiness: 100,
    ...overrides,
  }
}

describe('constantes de necesidades', () => {
  it('coinciden con los valores del documento de diseño', () => {
    expect(MIN_NEED).toBe(0)
    expect(MAX_NEED).toBe(100)
    expect(LOW_NEED_THRESHOLD).toBe(25)
    expect(HIGH_NEED_THRESHOLD).toBe(70)
    expect(NEED_DECAY_PER_HOUR).toEqual({
      satiety: 6,
      hygiene: 4,
      happiness: 5,
    })
    expect(FEED_SATIETY_GAIN).toBe(30)
    expect(PET_HAPPINESS_GAIN).toBe(10)
    expect(PET_COOLDOWN_MS).toBe(30 * MINUTE_MS)
  })
})

describe('createInitialNeeds', () => {
  it('inicia todas las necesidades al máximo con marca de tiempo inicial y sin mimos previos', () => {
    const state = createInitialNeeds(BASE_TIME)

    expect(state).toEqual({
      satiety: 100,
      hygiene: 100,
      happiness: 100,
      updatedAt: BASE_TIME,
      lastPettedAt: null,
    })
    expect(Number.isInteger(state.satiety)).toBe(true)
    expect(Number.isInteger(state.hygiene)).toBe(true)
    expect(Number.isInteger(state.happiness)).toBe(true)
  })
})

describe('getCurrentNeeds', () => {
  it('mantiene los mismos valores cuando no ha pasado tiempo', () => {
    const state = makeNeedsState({ satiety: 72, hygiene: 65, happiness: 80 })

    expect(getCurrentNeeds(state, BASE_TIME)).toEqual({
      satiety: 72,
      hygiene: 65,
      happiness: 80,
    })
  })

  it('no aumenta las necesidades si el reloj llega atrasado respecto a updatedAt', () => {
    const state = makeNeedsState({ satiety: 50, hygiene: 40, happiness: 30 })

    expect(getCurrentNeeds(state, BASE_TIME - HOUR_MS)).toEqual({
      satiety: 50,
      hygiene: 40,
      happiness: 30,
    })
  })

  it('aplica el desgaste exacto tras una hora', () => {
    const state = createInitialNeeds(BASE_TIME)

    expect(getCurrentNeeds(state, BASE_TIME + HOUR_MS)).toEqual({
      satiety: 94,
      hygiene: 96,
      happiness: 95,
    })
  })

  it('descuenta puntos completos con Math.floor en fracciones de hora', () => {
    const state = createInitialNeeds(BASE_TIME)

    // 9 min 59 s 999 ms: todavía no se cumple el primer punto de saciedad (cada 10 min)
    expect(getCurrentNeeds(state, BASE_TIME + 10 * MINUTE_MS - 1)).toEqual({
      satiety: 100,
      hygiene: 100,
      happiness: 100,
    })

    // 10 min: saciedad pierde 1 punto
    expect(getCurrentNeeds(state, BASE_TIME + 10 * MINUTE_MS)).toEqual({
      satiety: 99,
      hygiene: 100,
      happiness: 100,
    })

    // 12 min: felicidad también pierde 1 punto (cada 12 min)
    expect(getCurrentNeeds(state, BASE_TIME + 12 * MINUTE_MS)).toEqual({
      satiety: 99,
      hygiene: 100,
      happiness: 99,
    })

    // 15 min: higiene pierde 1 punto (cada 15 min)
    expect(getCurrentNeeds(state, BASE_TIME + 15 * MINUTE_MS)).toEqual({
      satiety: 99,
      hygiene: 99,
      happiness: 99,
    })
  })

  it('acota el desgaste a 0 tras mucho tiempo o marcas de tiempo extremas sin mutar el estado', () => {
    const state = createInitialNeeds(BASE_TIME)
    const snapshot = structuredClone(state)

    expect(getCurrentNeeds(state, BASE_TIME + 24 * HOUR_MS)).toEqual({
      satiety: 0,
      hygiene: 4,
      happiness: 0,
    })

    const maxNeeds = getCurrentNeeds(state, Number.MAX_SAFE_INTEGER)
    expect(maxNeeds).toEqual({
      satiety: 0,
      hygiene: 0,
      happiness: 0,
    })
    expect(Number.isInteger(maxNeeds.satiety)).toBe(true)
    expect(Number.isInteger(maxNeeds.hygiene)).toBe(true)
    expect(Number.isInteger(maxNeeds.happiness)).toBe(true)
    expect(state).toEqual(snapshot)
  })
})

describe('feed', () => {
  it('aplica el desgaste previo, suma +30 de saciedad hasta un máximo de 100 y actualiza updatedAt', () => {
    const state = makeNeedsState({
      satiety: 60,
      hygiene: 80,
      happiness: 70,
      lastPettedAt: BASE_TIME - 5 * MINUTE_MS,
    })
    const snapshot = structuredClone(state)
    const now = BASE_TIME + 2 * HOUR_MS

    // Tras 2 h: saciedad 60 - 12 = 48 -> +30 = 78; higiene 80 - 8 = 72; felicidad 70 - 10 = 60
    const next = feed(state, now)

    expect(next).toEqual({
      satiety: 78,
      hygiene: 72,
      happiness: 60,
      updatedAt: now,
      lastPettedAt: BASE_TIME - 5 * MINUTE_MS,
    })
    expect(state).toEqual(snapshot)
  })

  it('no supera 100 de saciedad al dar de comer', () => {
    const state = makeNeedsState({ satiety: 85 })

    expect(feed(state, BASE_TIME).satiety).toBe(100)
  })

  it('no retrocede updatedAt si now es anterior a updatedAt', () => {
    const state = makeNeedsState({ satiety: 50 })
    const next = feed(state, BASE_TIME - 10 * MINUTE_MS)

    expect(next.satiety).toBe(80)
    expect(next.updatedAt).toBe(BASE_TIME)
  })
})

describe('clean', () => {
  it('aplica el desgaste previo, restaura la higiene a 100 y actualiza updatedAt', () => {
    const state = makeNeedsState({
      satiety: 90,
      hygiene: 15,
      happiness: 80,
      lastPettedAt: BASE_TIME,
    })
    const snapshot = structuredClone(state)
    const now = BASE_TIME + HOUR_MS

    const next = clean(state, now)

    expect(next).toEqual({
      satiety: 84,
      hygiene: 100,
      happiness: 75,
      updatedAt: now,
      lastPettedAt: BASE_TIME,
    })
    expect(state).toEqual(snapshot)
  })

  it('deja la higiene en 100 tanto desde 0 como desde 99', () => {
    expect(clean(makeNeedsState({ hygiene: 0 }), BASE_TIME).hygiene).toBe(100)
    expect(clean(makeNeedsState({ hygiene: 99 }), BASE_TIME).hygiene).toBe(100)
  })
})

describe('pet, canPet y getPetCooldownRemainingMs', () => {
  it('permite mimar por primera vez cuando lastPettedAt es null y actualiza marcas de tiempo', () => {
    const state = makeNeedsState({
      satiety: 80,
      hygiene: 80,
      happiness: 50,
      lastPettedAt: null,
    })
    const now = BASE_TIME + HOUR_MS

    expect(canPet(state, now)).toBe(true)
    expect(getPetCooldownRemainingMs(state, now)).toBe(0)

    const next = pet(state, now)
    // Tras 1 h: saciedad 74, higiene 76, felicidad 45 -> +10 = 55
    expect(next).toEqual({
      satiety: 74,
      hygiene: 76,
      happiness: 55,
      updatedAt: now,
      lastPettedAt: now,
    })
  })

  it('impide mimar durante los 30 minutos de enfriamiento y devuelve el estado intacto', () => {
    const pettedAt = BASE_TIME
    const state = makeNeedsState({
      happiness: 50,
      updatedAt: pettedAt,
      lastPettedAt: pettedAt,
    })

    // Justo después de mimar
    expect(canPet(state, pettedAt)).toBe(false)
    expect(getPetCooldownRemainingMs(state, pettedAt)).toBe(PET_COOLDOWN_MS)
    expect(pet(state, pettedAt)).toEqual(state)

    // A los 10 minutos: no debe subir felicidad ni mover updatedAt
    const at10Min = pettedAt + 10 * MINUTE_MS
    expect(canPet(state, at10Min)).toBe(false)
    expect(getPetCooldownRemainingMs(state, at10Min)).toBe(20 * MINUTE_MS)
    expect(pet(state, at10Min)).toEqual(state)

    // 1 ms antes de cumplirse los 30 minutos
    const almostReady = pettedAt + PET_COOLDOWN_MS - 1
    expect(canPet(state, almostReady)).toBe(false)
    expect(getPetCooldownRemainingMs(state, almostReady)).toBe(1)
    expect(pet(state, almostReady)).toEqual(state)
  })

  it('vuelve a permitir mimar exactamente a los 30 minutos aplicando el desgaste previo', () => {
    const pettedAt = BASE_TIME
    const state = makeNeedsState({
      satiety: 80,
      hygiene: 80,
      happiness: 95,
      updatedAt: pettedAt,
      lastPettedAt: pettedAt,
    })
    const readyAt = pettedAt + PET_COOLDOWN_MS

    expect(canPet(state, readyAt)).toBe(true)
    expect(getPetCooldownRemainingMs(state, readyAt)).toBe(0)

    // En 30 min: saciedad -3 (77), higiene -2 (78), felicidad -2 (93) -> +10 acotado a 100
    expect(pet(state, readyAt)).toEqual({
      satiety: 77,
      hygiene: 78,
      happiness: 100,
      updatedAt: readyAt,
      lastPettedAt: readyAt,
    })
  })

  it('bloquea mimar si now es anterior a lastPettedAt', () => {
    const state = makeNeedsState({
      happiness: 50,
      updatedAt: BASE_TIME,
      lastPettedAt: BASE_TIME,
    })
    const backwards = BASE_TIME - 5 * MINUTE_MS

    expect(canPet(state, backwards)).toBe(false)
    expect(getPetCooldownRemainingMs(state, backwards)).toBe(
      PET_COOLDOWN_MS + 5 * MINUTE_MS,
    )
    expect(pet(state, backwards)).toEqual(state)
  })
})

describe('applyCareAction', () => {
  it('ejecuta la acción correspondiente según CareAction', () => {
    const state = makeNeedsState({ satiety: 40, hygiene: 30, happiness: 50 })
    const now = BASE_TIME + HOUR_MS

    expect(applyCareAction(state, 'feed', now)).toEqual(feed(state, now))
    expect(applyCareAction(state, 'clean', now)).toEqual(clean(state, now))
    expect(applyCareAction(state, 'pet', now)).toEqual(pet(state, now))
  })
})

describe('calculateMood', () => {
  it('devuelve happy solo cuando todas las necesidades superan 70', () => {
    expect(
      calculateMood(makeNeeds({ satiety: 71, hygiene: 71, happiness: 71 })),
    ).toBe('happy')
  })

  it('devuelve normal cuando todas están en 25 o más y alguna está en 70 o menos', () => {
    expect(
      calculateMood(makeNeeds({ satiety: 70, hygiene: 100, happiness: 100 })),
    ).toBe('normal')
    expect(
      calculateMood(makeNeeds({ satiety: 25, hygiene: 25, happiness: 25 })),
    ).toBe('normal')
  })

  it('devuelve sad si saciedad o felicidad bajan de 25 con higiene aceptable', () => {
    expect(
      calculateMood(makeNeeds({ satiety: 24, hygiene: 80, happiness: 80 })),
    ).toBe('sad')
    expect(
      calculateMood(makeNeeds({ satiety: 80, hygiene: 25, happiness: 24 })),
    ).toBe('sad')
  })

  it('devuelve dirty si higiene baja de 25, con prioridad sobre sad', () => {
    expect(
      calculateMood(makeNeeds({ satiety: 90, hygiene: 24, happiness: 90 })),
    ).toBe('dirty')
    expect(
      calculateMood(makeNeeds({ satiety: 10, hygiene: 24, happiness: 10 })),
    ).toBe('dirty')
  })

  it('devuelve sleeping si energy es 0 o negativo, por encima de cualquier otro ánimo', () => {
    expect(calculateMood(makeNeeds(), 0)).toBe('sleeping')
    expect(calculateMood(makeNeeds({ hygiene: 0, satiety: 0 }), -1)).toBe(
      'sleeping',
    )
    expect(calculateMood(makeNeeds({ satiety: 10 }), 0)).toBe('sleeping')
  })

  it('ignora energy cuando es mayor que 0 o no se indica', () => {
    expect(calculateMood(makeNeeds(), 1)).toBe('happy')
    expect(calculateMood(makeNeeds({ satiety: 20 }), 5)).toBe('sad')
  })
})

describe('escenario combinado de cuidados y paso del tiempo', () => {
  it('evoluciona el ánimo al descuidar y cuidar a la criatura con el tiempo', () => {
    const t0 = BASE_TIME
    let state = createInitialNeeds(t0)

    expect(calculateMood(getCurrentNeeds(state, t0))).toBe('happy')

    // 13 horas sin cuidados: saciedad 22 (< 25), higiene 48, felicidad 35 -> triste
    const t1 = t0 + 13 * HOUR_MS
    expect(calculateMood(getCurrentNeeds(state, t1))).toBe('sad')

    // 19 horas sin cuidados: saciedad 0, higiene 24 (< 25), felicidad 5 -> sucia
    const t2 = t0 + 19 * HOUR_MS
    expect(calculateMood(getCurrentNeeds(state, t2))).toBe('dirty')

    // Al limpiar, pasa de sucia a triste porque sigue con hambre y poca felicidad
    state = clean(state, t2)
    expect(calculateMood(getCurrentNeeds(state, t2))).toBe('sad')

    // Dar de comer y mimar; esperar dos ciclos de 30 min para volver a estar normal
    state = feed(state, t2)
    state = pet(state, t2)
    expect(calculateMood(getCurrentNeeds(state, t2))).toBe('sad')

    const t3 = t2 + 30 * MINUTE_MS
    state = pet(state, t3)
    expect(calculateMood(getCurrentNeeds(state, t3))).toBe('sad')

    const t4 = t2 + 60 * MINUTE_MS
    state = pet(state, t4)
    state = feed(state, t4)
    expect(getCurrentNeeds(state, t4)).toEqual({
      satiety: 54,
      hygiene: 96,
      happiness: 31,
    })
    expect(calculateMood(getCurrentNeeds(state, t4))).toBe('normal')
    expect(calculateMood(getCurrentNeeds(state, t4), 0)).toBe('sleeping')
  })
})
