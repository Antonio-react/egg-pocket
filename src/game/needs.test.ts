import { describe, expect, it } from 'vitest'
import type { Needs, NeedsState } from './types.ts'
import {
  FEED_SATIETY_GAIN,
  HIGH_NEED_THRESHOLD,
  HYGIENE_WARNING_THRESHOLD,
  INITIAL_NEEDS,
  LOW_NEED_THRESHOLD,
  MAX_NEED,
  MIN_NEED,
  NEED_DECAY_INTERVAL_MS,
  NEED_DECAY_PER_HOUR,
  PET_COOLDOWN_MS,
  PET_HAPPINESS_GAIN,
  applyCareAction,
  calculateMood,
  canPet,
  clean,
  createInitialNeeds,
  feed,
  getCreaturePose,
  getCurrentNeeds,
  getLowNeeds,
  getPetCooldownRemainingMs,
  hasEggshellBits,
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
    satietyUpdatedAt: BASE_TIME,
    hygieneUpdatedAt: BASE_TIME,
    happinessUpdatedAt: BASE_TIME,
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
    expect(HYGIENE_WARNING_THRESHOLD).toBe(50)
    expect(HIGH_NEED_THRESHOLD).toBe(70)
    expect(INITIAL_NEEDS).toEqual({
      satiety: 75,
      hygiene: 49,
      happiness: 100,
    })
    expect(NEED_DECAY_PER_HOUR).toEqual({
      satiety: 6,
      hygiene: 4,
      happiness: 5,
    })
    expect(NEED_DECAY_INTERVAL_MS).toEqual({
      satiety: 10 * MINUTE_MS,
      hygiene: 15 * MINUTE_MS,
      happiness: 12 * MINUTE_MS,
    })
    expect(FEED_SATIETY_GAIN).toBe(30)
    expect(PET_HAPPINESS_GAIN).toBe(24)
    expect(PET_COOLDOWN_MS).toBe(30 * MINUTE_MS)
  })
})

describe('createInitialNeeds', () => {
  it('inicia con 75 de saciedad, 49 de higiene (< 50) y 100 de felicidad con sus marcas independientes', () => {
    const state = createInitialNeeds(BASE_TIME)

    expect(state).toEqual({
      satiety: 75,
      hygiene: 49,
      happiness: 100,
      satietyUpdatedAt: BASE_TIME,
      hygieneUpdatedAt: BASE_TIME,
      happinessUpdatedAt: BASE_TIME,
      lastPettedAt: null,
    })
    expect(Number.isInteger(state.satiety)).toBe(true)
    expect(Number.isInteger(state.hygiene)).toBe(true)
    expect(Number.isInteger(state.happiness)).toBe(true)
    expect(state.hygiene).toBeLessThan(HYGIENE_WARNING_THRESHOLD)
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

  it('no aumenta ninguna necesidad si el reloj llega atrasado respecto a su marca de tiempo', () => {
    const state = makeNeedsState({
      satiety: 50,
      hygiene: 40,
      happiness: 30,
      satietyUpdatedAt: BASE_TIME + HOUR_MS,
      hygieneUpdatedAt: BASE_TIME,
      happinessUpdatedAt: BASE_TIME - HOUR_MS,
    })

    expect(getCurrentNeeds(state, BASE_TIME)).toEqual({
      satiety: 50,
      hygiene: 40,
      happiness: 25,
    })
  })

  it('aplica el desgaste exacto tras una hora', () => {
    const state = makeNeedsState()

    expect(getCurrentNeeds(state, BASE_TIME + HOUR_MS)).toEqual({
      satiety: 94,
      hygiene: 96,
      happiness: 95,
    })
  })

  it('descuenta puntos completos con Math.floor en fracciones de hora', () => {
    const state = makeNeedsState()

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

  it('calcula cada necesidad desde su propia marca de tiempo', () => {
    const state = makeNeedsState({
      satiety: 80,
      hygiene: 80,
      happiness: 80,
      satietyUpdatedAt: BASE_TIME,
      hygieneUpdatedAt: BASE_TIME + 30 * MINUTE_MS,
      happinessUpdatedAt: BASE_TIME + HOUR_MS,
    })

    // Evaluado a BASE_TIME + 2 h: saciedad -12 (2 h), higiene -6 (1,5 h), felicidad -5 (1 h)
    expect(getCurrentNeeds(state, BASE_TIME + 2 * HOUR_MS)).toEqual({
      satiety: 68,
      hygiene: 74,
      happiness: 75,
    })
  })

  it('acota el desgaste a 0 tras mucho tiempo o marcas de tiempo extremas sin mutar el estado', () => {
    const state = makeNeedsState()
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

describe('marcas de tiempo independientes y conservación de resto (opción 1b)', () => {
  it('limpiar cada 9 minutos durante 2 horas no congela la saciedad ni la felicidad', () => {
    let state = makeNeedsState()

    for (let minutes = 9; minutes < 120; minutes += 9) {
      state = clean(state, BASE_TIME + minutes * MINUTE_MS)
    }

    const at2Hours = getCurrentNeeds(state, BASE_TIME + 2 * HOUR_MS)
    expect(at2Hours.satiety).toBe(88)
    expect(at2Hours.happiness).toBe(90)
    expect(state.satietyUpdatedAt).toBe(BASE_TIME)
    expect(state.happinessUpdatedAt).toBe(BASE_TIME)
  })

  it('conserva el resto fraccionario de felicidad al mimar cada 30 minutos', () => {
    let state = makeNeedsState({
      satiety: 80,
      hygiene: 80,
      happiness: 15,
    })

    // A los 30 min pierde 2 puntos (24 min usados, 6 min de resto) y suma +24 -> 37
    const at30Min = BASE_TIME + 30 * MINUTE_MS
    state = pet(state, at30Min)
    expect(state.happiness).toBe(37)
    expect(state.happinessUpdatedAt).toBe(BASE_TIME + 24 * MINUTE_MS)

    // A los 60 min (36 min desde el último múltiplo) pierde 3 puntos y suma +24 -> 58 (no 59)
    const at60Min = BASE_TIME + 60 * MINUTE_MS
    state = pet(state, at60Min)
    expect(state.happiness).toBe(58)
    expect(state.happinessUpdatedAt).toBe(at60Min)
  })

  it('conserva el resto de saciedad cuando se da de comer antes de cumplirse el intervalo', () => {
    const state = makeNeedsState({ satiety: 50 })

    // Al minuto 9 aún no ha perdido punto: sube a 80 y conserva satietyUpdatedAt en BASE_TIME
    const fedAt9Min = feed(state, BASE_TIME + 9 * MINUTE_MS)
    expect(fedAt9Min.satiety).toBe(80)
    expect(fedAt9Min.satietyUpdatedAt).toBe(BASE_TIME)

    // Al minuto 10 pierde 1 punto con el resto acumulado -> 79
    expect(getCurrentNeeds(fedAt9Min, BASE_TIME + 10 * MINUTE_MS).satiety).toBe(
      79,
    )
  })

  it('no hace nada (no-op) cuando la necesidad afectada ya está en 100', () => {
    const state = makeNeedsState({
      satiety: 100,
      hygiene: 100,
      happiness: 100,
    })

    expect(feed(state, BASE_TIME + 9 * MINUTE_MS)).toEqual(state)
    expect(clean(state, BASE_TIME + 14 * MINUTE_MS)).toEqual(state)

    const petted = pet(state, BASE_TIME + 11 * MINUTE_MS)
    expect(petted).toEqual(state)
    expect(petted.lastPettedAt).toBeNull()
  })

  it('reinicia a now solo la marca de tiempo de la necesidad que alcanza 100', () => {
    const state = makeNeedsState({
      satiety: 85,
      hygiene: 49,
      happiness: 95,
    })

    const cleanedAt14 = clean(state, BASE_TIME + 14 * MINUTE_MS)
    expect(cleanedAt14.hygiene).toBe(100)
    expect(cleanedAt14.hygieneUpdatedAt).toBe(BASE_TIME + 14 * MINUTE_MS)
    expect(cleanedAt14.satietyUpdatedAt).toBe(BASE_TIME)
    expect(cleanedAt14.happinessUpdatedAt).toBe(BASE_TIME)

    const fedAt9 = feed(state, BASE_TIME + 9 * MINUTE_MS)
    expect(fedAt9.satiety).toBe(100)
    expect(fedAt9.satietyUpdatedAt).toBe(BASE_TIME + 9 * MINUTE_MS)
    expect(fedAt9.hygieneUpdatedAt).toBe(BASE_TIME)
    expect(fedAt9.happinessUpdatedAt).toBe(BASE_TIME)

    const pettedAt11 = pet(state, BASE_TIME + 11 * MINUTE_MS)
    expect(pettedAt11.happiness).toBe(100)
    expect(pettedAt11.happinessUpdatedAt).toBe(BASE_TIME + 11 * MINUTE_MS)
    expect(pettedAt11.lastPettedAt).toBe(BASE_TIME + 11 * MINUTE_MS)
    expect(pettedAt11.satietyUpdatedAt).toBe(BASE_TIME)
    expect(pettedAt11.hygieneUpdatedAt).toBe(BASE_TIME)
  })

  it('reinicia a now la marca de tiempo cuando la necesidad partía de 0', () => {
    const state = makeNeedsState({ satiety: 100 })
    const after19Hours = BASE_TIME + 19 * HOUR_MS

    // Tras 19 h la saciedad lleva tiempo en 0; al comer sube a 30 y reinicia a after19Hours
    const fed = feed(state, after19Hours)
    expect(fed.satiety).toBe(30)
    expect(fed.satietyUpdatedAt).toBe(after19Hours)

    // 1 min después sigue en 30 (no arrastra tiempo sobrante) y a los 10 min baja a 29
    expect(getCurrentNeeds(fed, after19Hours + MINUTE_MS).satiety).toBe(30)
    expect(getCurrentNeeds(fed, after19Hours + 10 * MINUTE_MS).satiety).toBe(29)
  })
})

describe('feed', () => {
  it('aplica el desgaste previo de saciedad, suma +30 y avanza su marca en múltiplos de 10 min sin tocar las otras', () => {
    const state = makeNeedsState({
      satiety: 60,
      hygiene: 80,
      happiness: 70,
      lastPettedAt: BASE_TIME - 5 * MINUTE_MS,
    })
    const snapshot = structuredClone(state)
    const now = BASE_TIME + 2 * HOUR_MS + 7 * MINUTE_MS

    // En 2 h 7 min pierde 12 puntos (120 min usados): 60 - 12 = 48 -> +30 = 78
    const next = feed(state, now)

    expect(next).toEqual({
      satiety: 78,
      hygiene: 80,
      happiness: 70,
      satietyUpdatedAt: BASE_TIME + 2 * HOUR_MS,
      hygieneUpdatedAt: BASE_TIME,
      happinessUpdatedAt: BASE_TIME,
      lastPettedAt: BASE_TIME - 5 * MINUTE_MS,
    })
    expect(state).toEqual(snapshot)
  })

  it('no supera 100 de saciedad al dar de comer', () => {
    const state = makeNeedsState({ satiety: 85 })

    expect(feed(state, BASE_TIME).satiety).toBe(100)
  })

  it('no retrocede satietyUpdatedAt si now es anterior a satietyUpdatedAt', () => {
    const state = makeNeedsState({ satiety: 50 })
    const next = feed(state, BASE_TIME - 10 * MINUTE_MS)

    expect(next.satiety).toBe(80)
    expect(next.satietyUpdatedAt).toBe(BASE_TIME)

    const fromZero = makeNeedsState({ satiety: 0 })
    const nextFromZero = feed(fromZero, BASE_TIME - 10 * MINUTE_MS)
    expect(nextFromZero.satiety).toBe(30)
    expect(nextFromZero.satietyUpdatedAt).toBe(BASE_TIME)
  })
})

describe('clean', () => {
  it('restaura la higiene a 100 y reinicia solo hygieneUpdatedAt a now sin tocar las otras necesidades', () => {
    const state = makeNeedsState({
      satiety: 90,
      hygiene: 15,
      happiness: 80,
      lastPettedAt: BASE_TIME,
    })
    const snapshot = structuredClone(state)
    const now = BASE_TIME + HOUR_MS + 5 * MINUTE_MS

    const next = clean(state, now)

    expect(next).toEqual({
      satiety: 90,
      hygiene: 100,
      happiness: 80,
      satietyUpdatedAt: BASE_TIME,
      hygieneUpdatedAt: now,
      happinessUpdatedAt: BASE_TIME,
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
  it('permite mimar por primera vez cuando lastPettedAt es null y avanza happinessUpdatedAt en múltiplos de 12 min', () => {
    const state = makeNeedsState({
      satiety: 80,
      hygiene: 80,
      happiness: 50,
      lastPettedAt: null,
    })
    const now = BASE_TIME + HOUR_MS + 5 * MINUTE_MS

    expect(canPet(state, now)).toBe(true)
    expect(getPetCooldownRemainingMs(state, now)).toBe(0)

    // En 1 h 5 min: felicidad pierde 5 puntos (60 min usados): 50 - 5 = 45 -> +24 = 69
    const next = pet(state, now)
    expect(next).toEqual({
      satiety: 80,
      hygiene: 80,
      happiness: 69,
      satietyUpdatedAt: BASE_TIME,
      hygieneUpdatedAt: BASE_TIME,
      happinessUpdatedAt: BASE_TIME + HOUR_MS,
      lastPettedAt: now,
    })
  })

  it('desde 0 hacen falta dos mimos para que la felicidad deje de estar baja', () => {
    const firstPet = pet(makeNeedsState({ happiness: 0 }), BASE_TIME)
    expect(firstPet.happiness).toBe(24)
    expect(getLowNeeds(firstPet)).toContain('happiness')

    // En los 30 min de espera pierde 2 puntos: 24 - 2 + 24 = 46
    const secondPet = pet(firstPet, BASE_TIME + PET_COOLDOWN_MS)
    expect(secondPet.happiness).toBe(46)
    expect(getLowNeeds(secondPet)).not.toContain('happiness')
  })

  it('impide mimar durante los 30 minutos de enfriamiento y devuelve el estado intacto', () => {
    const pettedAt = BASE_TIME
    const state = makeNeedsState({
      happiness: 50,
      happinessUpdatedAt: pettedAt,
      lastPettedAt: pettedAt,
    })

    // Justo después de mimar
    expect(canPet(state, pettedAt)).toBe(false)
    expect(getPetCooldownRemainingMs(state, pettedAt)).toBe(PET_COOLDOWN_MS)
    expect(pet(state, pettedAt)).toEqual(state)

    // A los 10 minutos: no debe subir felicidad ni mover marcas de tiempo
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
      satietyUpdatedAt: pettedAt,
      hygieneUpdatedAt: pettedAt,
      happinessUpdatedAt: pettedAt,
      lastPettedAt: pettedAt,
    })
    const readyAt = pettedAt + PET_COOLDOWN_MS

    expect(canPet(state, readyAt)).toBe(true)
    expect(getPetCooldownRemainingMs(state, readyAt)).toBe(0)

    // En 30 min: felicidad pierde 2 puntos -> 93 + 24 = 100 (tope), reinicia happinessUpdatedAt a readyAt
    expect(pet(state, readyAt)).toEqual({
      satiety: 80,
      hygiene: 80,
      happiness: 100,
      satietyUpdatedAt: pettedAt,
      hygieneUpdatedAt: pettedAt,
      happinessUpdatedAt: readyAt,
      lastPettedAt: readyAt,
    })
  })

  it('bloquea mimar si now es anterior a lastPettedAt', () => {
    const state = makeNeedsState({
      happiness: 50,
      happinessUpdatedAt: BASE_TIME,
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

describe('calculateMood y getCreaturePose', () => {
  it('devuelve base happy solo cuando todas las necesidades superan 70', () => {
    const mood = calculateMood(
      makeNeeds({ satiety: 71, hygiene: 71, happiness: 71 }),
    )
    expect(mood).toEqual({
      base: 'happy',
      dirty: false,
      hungry: false,
      unhappy: false,
      sleeping: false,
      peeking: false,
    })
    expect(getCreaturePose(mood)).toBe('happy')
  })

  it('devuelve base normal cuando todas están en 25 o más y alguna está en 70 o menos', () => {
    for (const needs of [
      makeNeeds({ satiety: 70, hygiene: 100, happiness: 100 }),
      makeNeeds({ satiety: 75, hygiene: 49, happiness: 100 }),
      makeNeeds({ satiety: 25, hygiene: 25, happiness: 25 }),
    ]) {
      const mood = calculateMood(needs)
      expect(mood.base).toBe('normal')
      expect(mood.dirty).toBe(false)
      expect(mood.hungry).toBe(false)
      expect(mood.unhappy).toBe(false)
      expect(getCreaturePose(mood)).toBe('normal')
    }
  })

  it('distingue hambre (saciedad < 25) de tristeza (felicidad < 25) y permite ambas', () => {
    const hungryOnly = calculateMood(
      makeNeeds({ satiety: 24, hygiene: 80, happiness: 80 }),
    )
    expect(hungryOnly).toMatchObject({
      base: 'sad',
      dirty: false,
      hungry: true,
      unhappy: false,
    })
    expect(getCreaturePose(hungryOnly)).toBe('hungry')

    const unhappyOnly = calculateMood(
      makeNeeds({ satiety: 80, hygiene: 25, happiness: 24 }),
    )
    expect(unhappyOnly).toMatchObject({
      base: 'sad',
      dirty: false,
      hungry: false,
      unhappy: true,
    })
    expect(getCreaturePose(unhappyOnly)).toBe('sad')

    const both = calculateMood(
      makeNeeds({ satiety: 10, hygiene: 80, happiness: 10 }),
    )
    expect(both).toMatchObject({
      base: 'sad',
      dirty: false,
      hungry: true,
      unhappy: true,
    })
    expect(getCreaturePose(both)).toBe('sad')
  })

  it('indica dirty cuando solo higiene baja de 25, hungry-dirty con hambre y sad-dirty con falta de cariño', () => {
    const dirtyOnly = calculateMood(
      makeNeeds({ satiety: 90, hygiene: 24, happiness: 90 }),
    )
    expect(dirtyOnly).toMatchObject({
      base: 'normal',
      dirty: true,
      hungry: false,
      unhappy: false,
    })
    expect(getCreaturePose(dirtyOnly)).toBe('dirty')

    const hungryAndDirty = calculateMood(
      makeNeeds({ satiety: 10, hygiene: 24, happiness: 80 }),
    )
    expect(hungryAndDirty).toMatchObject({
      base: 'sad',
      dirty: true,
      hungry: true,
      unhappy: false,
    })
    expect(getCreaturePose(hungryAndDirty)).toBe('hungry-dirty')

    const unhappyAndDirty = calculateMood(
      makeNeeds({ satiety: 80, hygiene: 24, happiness: 10 }),
    )
    expect(unhappyAndDirty).toMatchObject({
      base: 'sad',
      dirty: true,
      hungry: false,
      unhappy: true,
    })
    expect(getCreaturePose(unhappyAndDirty)).toBe('sad-dirty')

    const allLow = calculateMood(
      makeNeeds({ satiety: 10, hygiene: 24, happiness: 10 }),
    )
    expect(allLow).toMatchObject({
      base: 'sad',
      dirty: true,
      hungry: true,
      unhappy: true,
    })
    expect(getCreaturePose(allLow)).toBe('sad-dirty')
  })

  it('duerme si energy <= 0 incluso con awakeAtNight, conservando suciedad, hambre y tristeza', () => {
    const sleepingHappy = calculateMood(makeNeeds(), { energy: 0 })
    expect(sleepingHappy.sleeping).toBe(true)
    expect(getCreaturePose(sleepingHappy)).toBe('sleeping')

    const sleepingDirtyHungry = calculateMood(
      makeNeeds({ hygiene: 0, satiety: 0, happiness: 10 }),
      { energy: -1, isNight: true, awakeAtNight: true },
    )
    expect(sleepingDirtyHungry).toEqual({
      base: 'sad',
      dirty: true,
      hungry: true,
      unhappy: true,
      sleeping: true,
      peeking: false,
    })
    expect(getCreaturePose(sleepingDirtyHungry)).toBe('sleeping-dirty')
  })

  it('duerme de noche salvo que se haya despertado con energía positiva', () => {
    const nightSleep = calculateMood(makeNeeds(), { isNight: true, energy: 3 })
    expect(nightSleep.sleeping).toBe(true)
    expect(getCreaturePose(nightSleep)).toBe('sleeping')

    const nightAwake = calculateMood(makeNeeds(), {
      isNight: true,
      energy: 3,
      awakeAtNight: true,
    })
    expect(nightAwake.sleeping).toBe(false)
    expect(getCreaturePose(nightAwake)).toBe('happy')

    const dayPositiveEnergy = calculateMood(makeNeeds({ satiety: 20 }), {
      energy: 5,
    })
    expect(dayPositiveEnergy.sleeping).toBe(false)
    expect(getCreaturePose(dayPositiveEnergy)).toBe('hungry')
  })

  it('resuelve peeking y peeking-dirty solo cuando está dormida', () => {
    const peekingClean = calculateMood(makeNeeds(), {
      isNight: true,
      peeking: true,
    })
    expect(peekingClean.sleeping).toBe(true)
    expect(peekingClean.peeking).toBe(true)
    expect(getCreaturePose(peekingClean)).toBe('peeking')

    const peekingDirty = calculateMood(makeNeeds({ hygiene: 10 }), {
      energy: 0,
      peeking: true,
    })
    expect(peekingDirty.sleeping).toBe(true)
    expect(peekingDirty.dirty).toBe(true)
    expect(peekingDirty.peeking).toBe(true)
    expect(getCreaturePose(peekingDirty)).toBe('peeking-dirty')

    const awakeWithPeekingFlag = calculateMood(makeNeeds(), {
      isNight: false,
      energy: 5,
      peeking: true,
    })
    expect(awakeWithPeekingFlag.sleeping).toBe(false)
    expect(awakeWithPeekingFlag.peeking).toBe(false)
    expect(getCreaturePose(awakeWithPeekingFlag)).toBe('happy')
  })
})

describe('hasEggshellBits', () => {
  const BORN = 1_000_000

  it('recién nacida tiene restos de cáscara a su lado', () => {
    expect(hasEggshellBits(createInitialNeeds(BORN))).toBe(true)
  })

  it('siguen ahí aunque pase el tiempo, coma o la mimen', () => {
    const later = BORN + 10 * 60 * 60 * 1000
    const state = pet(feed(createInitialNeeds(BORN), later), later)

    expect(hasEggshellBits(state)).toBe(true)
  })

  it('al limpiarla por primera vez se quitan y ya no vuelven', () => {
    const cleaned = clean(createInitialNeeds(BORN), BORN + 1000)
    const muchLater = BORN + 30 * 60 * 60 * 1000

    expect(hasEggshellBits(cleaned)).toBe(false)
    expect(getCurrentNeeds(cleaned, muchLater).hygiene).toBeLessThan(49)
    expect(hasEggshellBits(cleaned)).toBe(false)
  })
})

describe('getLowNeeds', () => {
  it('devuelve una lista vacía si todo está bien', () => {
    expect(getLowNeeds(makeNeeds())).toEqual([])
  })

  it.each(['satiety', 'hygiene', 'happiness'] as const)(
    'devuelve solo %s si es la única baja',
    (need) => {
      expect(getLowNeeds(makeNeeds({ [need]: 10 }))).toEqual([need])
    },
  )

  it('devuelve todas las que están bajas, en orden: saciedad, higiene y felicidad', () => {
    expect(
      getLowNeeds(makeNeeds({ happiness: 0, hygiene: 10, satiety: 24 })),
    ).toEqual(['satiety', 'hygiene', 'happiness'])
  })

  it('no incluye la que no está baja', () => {
    expect(getLowNeeds(makeNeeds({ satiety: 10, happiness: 10 }))).toEqual([
      'satiety',
      'happiness',
    ])
  })

  it('cuenta como baja a 24 y no a 25', () => {
    expect(getLowNeeds(makeNeeds({ hygiene: 24 }))).toEqual(['hygiene'])
    expect(getLowNeeds(makeNeeds({ hygiene: 25 }))).toEqual([])
  })
})

describe('escenario combinado de cuidados y paso del tiempo', () => {
  it('evoluciona el ánimo desde 75/49/100 al descuidar y cuidar a la criatura conservando los restos', () => {
    const t0 = BASE_TIME
    let state = createInitialNeeds(t0)

    const initialNeeds = getCurrentNeeds(state, t0)
    expect(initialNeeds).toEqual({ satiety: 75, hygiene: 49, happiness: 100 })
    expect(initialNeeds.hygiene).toBeLessThan(HYGIENE_WARNING_THRESHOLD)
    expect(getCreaturePose(calculateMood(initialNeeds))).toBe('normal')

    // 6 h 15 min sin cuidados: higiene 24 (< 25) antes que saciedad (38) y felicidad (69) -> sucia
    const t1 = t0 + 6 * HOUR_MS + 15 * MINUTE_MS
    expect(getCurrentNeeds(state, t1)).toEqual({
      satiety: 38,
      hygiene: 24,
      happiness: 69,
    })
    expect(getCreaturePose(calculateMood(getCurrentNeeds(state, t1)))).toBe(
      'dirty',
    )

    // Al limpiar, higiene vuelve a 100 y solo se reinicia hygieneUpdatedAt; el ánimo pasa a normal
    state = clean(state, t1)
    expect(state.hygieneUpdatedAt).toBe(t1)
    expect(state.satietyUpdatedAt).toBe(t0)
    expect(state.happinessUpdatedAt).toBe(t0)
    expect(getCreaturePose(calculateMood(getCurrentNeeds(state, t1)))).toBe(
      'normal',
    )

    // 8 h 30 min desde t0: saciedad 24 (< 25) conservando los restos previos -> hambrienta
    const t2 = t0 + 8 * HOUR_MS + 30 * MINUTE_MS
    expect(getCurrentNeeds(state, t2)).toEqual({
      satiety: 24,
      hygiene: 91,
      happiness: 58,
    })
    expect(getCreaturePose(calculateMood(getCurrentNeeds(state, t2)))).toBe(
      'hungry',
    )

    // En t2: dos comidas y un mimo (58 + 24 = 82, conserva sus 6 min de resto: 504 min) -> contenta
    state = feed(state, t2)
    state = feed(state, t2)
    state = pet(state, t2)
    expect(getCurrentNeeds(state, t2)).toEqual({
      satiety: 84,
      hygiene: 91,
      happiness: 82,
    })
    expect(getCreaturePose(calculateMood(getCurrentNeeds(state, t2)))).toBe(
      'happy',
    )

    // 30 min después: felicidad ha perdido 3 puntos (79) y al mimar llega al tope de 100 -> sigue contenta
    const t3 = t2 + 30 * MINUTE_MS
    state = pet(state, t3)
    expect(getCurrentNeeds(state, t3)).toEqual({
      satiety: 81,
      hygiene: 89,
      happiness: 100,
    })
    expect(getCreaturePose(calculateMood(getCurrentNeeds(state, t3)))).toBe(
      'happy',
    )
    expect(
      getCreaturePose(calculateMood(getCurrentNeeds(state, t3), { energy: 0 })),
    ).toBe('sleeping')
  })
})
