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
  NIGHT_DECAY_DIVISOR,
  NIGHT_DECAY_END_HOUR,
  NIGHT_DECAY_START_HOUR,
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
/**
 * Las pruebas empiezan a las 8:00 (hora local) para que las de pocas horas no
 * crucen la noche, en la que las necesidades bajan a la mitad (de 23:00 a 7:00).
 */
const BASE_TIME = new Date(2026, 0, 15, 8, 0, 0, 0).getTime()

/** Instante local del 15 de enero de 2026 (día 15) o de los días siguientes. */
function localTime(day: number, hour: number, minute = 0): number {
  return new Date(2026, 0, day, hour, minute, 0, 0).getTime()
}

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
      happiness: 3,
    })
    expect(NEED_DECAY_INTERVAL_MS).toEqual({
      satiety: 10 * MINUTE_MS,
      hygiene: 15 * MINUTE_MS,
      happiness: 20 * MINUTE_MS,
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
      happiness: 27,
    })
  })

  it('aplica el desgaste exacto tras una hora', () => {
    const state = makeNeedsState()

    expect(getCurrentNeeds(state, BASE_TIME + HOUR_MS)).toEqual({
      satiety: 94,
      hygiene: 96,
      happiness: 97,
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

    // 15 min: higiene pierde 1 punto (cada 15 min); la felicidad aún no
    expect(getCurrentNeeds(state, BASE_TIME + 15 * MINUTE_MS)).toEqual({
      satiety: 99,
      hygiene: 99,
      happiness: 100,
    })

    // 19 min 59 s 999 ms: la felicidad todavía no ha perdido ningún punto
    expect(
      getCurrentNeeds(state, BASE_TIME + 20 * MINUTE_MS - 1).happiness,
    ).toBe(100)

    // 20 min: felicidad pierde 1 punto (cada 20 min) y saciedad lleva 2
    expect(getCurrentNeeds(state, BASE_TIME + 20 * MINUTE_MS)).toEqual({
      satiety: 98,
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

    // Evaluado a BASE_TIME + 2 h: saciedad -12 (2 h), higiene -6 (1,5 h), felicidad -3 (1 h)
    expect(getCurrentNeeds(state, BASE_TIME + 2 * HOUR_MS)).toEqual({
      satiety: 68,
      hygiene: 74,
      happiness: 77,
    })
  })

  it('acota el desgaste a 0 tras mucho tiempo o marcas de tiempo extremas sin mutar el estado', () => {
    const state = makeNeedsState()
    const snapshot = structuredClone(state)

    // 24 h desde las 8:00: 16 h de día y 8 h de noche a la mitad
    expect(getCurrentNeeds(state, BASE_TIME + 24 * HOUR_MS)).toEqual({
      satiety: 0,
      hygiene: 20,
      happiness: 40,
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
    expect(at2Hours.happiness).toBe(94)
    expect(state.satietyUpdatedAt).toBe(BASE_TIME)
    expect(state.happinessUpdatedAt).toBe(BASE_TIME)
  })

  it('conserva el resto fraccionario de felicidad al mimar cada 30 minutos', () => {
    let state = makeNeedsState({
      satiety: 80,
      hygiene: 80,
      happiness: 15,
    })

    // A los 30 min pierde 1 punto (20 min usados, 10 min de resto) y suma +24 -> 38
    const at30Min = BASE_TIME + 30 * MINUTE_MS
    state = pet(state, at30Min)
    expect(state.happiness).toBe(38)
    expect(state.happinessUpdatedAt).toBe(BASE_TIME + 20 * MINUTE_MS)

    // A los 60 min (40 min desde el último múltiplo) pierde 2 puntos y suma +24 -> 60 (no 61)
    const at60Min = BASE_TIME + 60 * MINUTE_MS
    state = pet(state, at60Min)
    expect(state.happiness).toBe(60)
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
    const afterOneDay = BASE_TIME + 24 * HOUR_MS

    // Tras un día la saciedad lleva tiempo en 0; al comer sube a 30 y reinicia a esa hora (8:00)
    const fed = feed(state, afterOneDay)
    expect(fed.satiety).toBe(30)
    expect(fed.satietyUpdatedAt).toBe(afterOneDay)

    // 1 min después sigue en 30 (no arrastra tiempo sobrante) y a los 10 min baja a 29
    expect(getCurrentNeeds(fed, afterOneDay + MINUTE_MS).satiety).toBe(30)
    expect(getCurrentNeeds(fed, afterOneDay + 10 * MINUTE_MS).satiety).toBe(29)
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
  it('permite mimar por primera vez cuando lastPettedAt es null y avanza happinessUpdatedAt en múltiplos de 20 min', () => {
    const state = makeNeedsState({
      satiety: 80,
      hygiene: 80,
      happiness: 50,
      lastPettedAt: null,
    })
    const now = BASE_TIME + HOUR_MS + 5 * MINUTE_MS

    expect(canPet(state, now)).toBe(true)
    expect(getPetCooldownRemainingMs(state, now)).toBe(0)

    // En 1 h 5 min: felicidad pierde 3 puntos (60 min usados): 50 - 3 = 47 -> +24 = 71
    const next = pet(state, now)
    expect(next).toEqual({
      satiety: 80,
      hygiene: 80,
      happiness: 71,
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

    // En los 30 min de espera pierde 1 punto: 24 - 1 + 24 = 47
    const secondPet = pet(firstPet, BASE_TIME + PET_COOLDOWN_MS)
    expect(secondPet.happiness).toBe(47)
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

    // En 30 min: felicidad pierde 1 punto -> 94 + 24 = 100 (tope), reinicia happinessUpdatedAt a readyAt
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

describe('felicidad a 3 puntos por hora', () => {
  /**
   * Simula varios días en los que solo se la mima, una vez por visita, a las
   * horas locales dadas, desde las 0:00 del primer día. Devuelve la felicidad
   * más baja que ha tenido, mirándola cada minuto.
   */
  function lowestHappinessWithVisits(visitHours: number[], days: number) {
    const start = localTime(15, 0)
    let state = makeNeedsState({
      satietyUpdatedAt: start,
      hygieneUpdatedAt: start,
      happinessUpdatedAt: start,
    })
    let lowest = MAX_NEED
    const visits = new Set(
      Array.from({ length: days }, (_, day) =>
        visitHours.map((hour) => day * 24 * 60 + hour * 60),
      ).flat(),
    )

    for (let minute = 0; minute <= days * 24 * 60; minute += 1) {
      const now = start + minute * MINUTE_MS
      // Se mide antes de mimar: es lo que se ve al abrir la app
      lowest = Math.min(lowest, getCurrentNeeds(state, now).happiness)
      if (visits.has(minute)) {
        state = pet(state, now)
      }
    }

    return lowest
  }

  it('de día baja 1 punto cada 20 minutos: 3 por hora', () => {
    const state = makeNeedsState()

    expect(getCurrentNeeds(state, BASE_TIME + HOUR_MS).happiness).toBe(97)
    expect(getCurrentNeeds(state, BASE_TIME + 10 * HOUR_MS).happiness).toBe(70)
  })

  it('desde 100 a las 8:00 llega a 0 al día siguiente a las 21:20, contando la noche a la mitad', () => {
    const state = makeNeedsState()
    const empty = localTime(16, 21, 20)

    expect(getCurrentNeeds(state, empty - 1).happiness).toBe(1)
    expect(getCurrentNeeds(state, empty).happiness).toBe(0)
    expect(getCurrentNeeds(state, empty + 24 * HOUR_MS).happiness).toBe(0)
  })

  it('desde 100 a las 8:00 se pone triste (por debajo de 25) al día siguiente a las 13:20', () => {
    const state = makeNeedsState()
    const sadAt = localTime(16, 13, 20)

    expect(getCurrentNeeds(state, sadAt - 1).happiness).toBe(LOW_NEED_THRESHOLD)
    expect(getCurrentNeeds(state, sadAt).happiness).toBe(LOW_NEED_THRESHOLD - 1)
  })

  it('los intervalos de las tres necesidades son milisegundos enteros', () => {
    expect(Number.isInteger(NEED_DECAY_INTERVAL_MS.satiety)).toBe(true)
    expect(Number.isInteger(NEED_DECAY_INTERVAL_MS.hygiene)).toBe(true)
    expect(Number.isInteger(NEED_DECAY_INTERVAL_MS.happiness)).toBe(true)
  })

  it('la saciedad y la higiene bajan igual que antes', () => {
    const state = makeNeedsState()
    const at5Hours = getCurrentNeeds(state, BASE_TIME + 5 * HOUR_MS)

    expect(at5Hours.satiety).toBe(70)
    expect(at5Hours.hygiene).toBe(80)
  })

  it('un mimo (+24) compensa 8 horas de felicidad perdida', () => {
    const state = makeNeedsState({ happiness: 50 })
    const at8Hours = BASE_TIME + 8 * HOUR_MS

    expect(getCurrentNeeds(state, at8Hours).happiness).toBe(26)
    expect(pet(state, at8Hours).happiness).toBe(50)
  })

  it('entrando 3 veces al día y mimándola en cada visita, nunca se pone triste', () => {
    const lowest = lowestHappinessWithVisits([8, 14, 21], 7)

    expect(lowest).toBeGreaterThanOrEqual(LOW_NEED_THRESHOLD)
  })

  it('entrando solo 2 veces al día y mimándola, acaba triste', () => {
    const lowest = lowestHappinessWithVisits([8, 20], 7)

    expect(lowest).toBeLessThan(LOW_NEED_THRESHOLD)
  })
})

describe('de 23:00 a 7:00 las necesidades bajan a la mitad', () => {
  function fullAt(time: number): NeedsState {
    return makeNeedsState({
      satietyUpdatedAt: time,
      hygieneUpdatedAt: time,
      happinessUpdatedAt: time,
    })
  }

  it('la noche va de las 23:00 a las 7:00 y cuenta a la mitad', () => {
    expect(NIGHT_DECAY_START_HOUR).toBe(23)
    expect(NIGHT_DECAY_END_HOUR).toBe(7)
    expect(NIGHT_DECAY_DIVISOR).toBe(2)
  })

  it('de día bajan a la velocidad normal', () => {
    expect(
      getCurrentNeeds(fullAt(localTime(15, 9)), localTime(15, 10)),
    ).toEqual({ satiety: 94, hygiene: 96, happiness: 97 })
  })

  it('de noche, una hora gasta la mitad: 3 de saciedad, 2 de higiene y 1,5 de felicidad', () => {
    expect(
      getCurrentNeeds(fullAt(localTime(15, 23)), localTime(16, 1)),
    ).toEqual({ satiety: 94, hygiene: 96, happiness: 97 })
  })

  it('una noche entera (8 horas) gasta lo mismo que 4 horas de día', () => {
    const night = getCurrentNeeds(fullAt(localTime(15, 23)), localTime(16, 7))
    const fourDayHours = getCurrentNeeds(
      fullAt(localTime(15, 9)),
      localTime(15, 13),
    )

    expect(night).toEqual({ satiety: 76, hygiene: 84, happiness: 88 })
    expect(night).toEqual(fourDayHours)
  })

  it('en un día entero la felicidad pierde 60 en vez de 72', () => {
    const state = fullAt(localTime(15, 7))

    expect(getCurrentNeeds(state, localTime(16, 7))).toEqual({
      satiety: 0,
      hygiene: 20,
      happiness: 40,
    })
  })

  it('empieza a contar a la mitad justo a las 23:00', () => {
    const state = fullAt(localTime(15, 23))

    // 40 min de noche = 20 min de día: 1 punto de felicidad
    expect(getCurrentNeeds(state, localTime(15, 23, 40) - 1).happiness).toBe(
      100,
    )
    expect(getCurrentNeeds(state, localTime(15, 23, 40)).happiness).toBe(99)
  })

  it('vuelve a la velocidad normal justo a las 7:00', () => {
    const state = fullAt(localTime(16, 7))

    expect(getCurrentNeeds(state, localTime(16, 7, 20) - 1).happiness).toBe(100)
    expect(getCurrentNeeds(state, localTime(16, 7, 20)).happiness).toBe(99)
  })

  it('si el rato cruza las 23:00, cuenta entero lo de antes y a la mitad lo de después', () => {
    // 30 min de día + 30 min de noche = 45 min: 4 de saciedad y 2 de felicidad
    expect(
      getCurrentNeeds(fullAt(localTime(15, 22, 30)), localTime(15, 23, 30)),
    ).toEqual({ satiety: 96, hygiene: 97, happiness: 98 })
  })

  it('si el rato cruza las 7:00, cuenta a la mitad lo de antes y entero lo de después', () => {
    expect(
      getCurrentNeeds(fullAt(localTime(16, 6, 30)), localTime(16, 7, 30)),
    ).toEqual({ satiety: 96, hygiene: 97, happiness: 98 })
  })

  it('con la barra llena a las 23:00, tiene hambre a las 15:40 y no a las 11:30', () => {
    const state = fullAt(localTime(15, 23))

    // Sin la noche a la mitad, a las 11:30 ya tendría hambre; ahora le quedan 49
    expect(getCurrentNeeds(state, localTime(16, 11, 30)).satiety).toBe(49)
    expect(getCurrentNeeds(state, localTime(16, 15, 40) - 1).satiety).toBe(
      LOW_NEED_THRESHOLD,
    )
    expect(getCurrentNeeds(state, localTime(16, 15, 40)).satiety).toBe(
      LOW_NEED_THRESHOLD - 1,
    )
  })

  it('varios días sin entrar: cada noche cuenta a la mitad y nunca baja de 0', () => {
    const state = fullAt(localTime(15, 8))

    // Felicidad: -45 (8 a 23) -12 (noche) = 43 a las 7:00; -36 (7 a 19) = 7
    expect(getCurrentNeeds(state, localTime(16, 19)).happiness).toBe(7)
    expect(getCurrentNeeds(state, localTime(18, 8))).toEqual({
      satiety: 0,
      hygiene: 0,
      happiness: 0,
    })
  })

  it('al comer de noche conserva el resto de tiempo hasta el siguiente punto', () => {
    const state = makeNeedsState({
      satiety: 50,
      satietyUpdatedAt: localTime(15, 23),
    })

    // 30 min de noche = 15 de día: pierde 1 punto (usa 20 min reales) y le quedan 10
    const fed = feed(state, localTime(15, 23, 30))
    expect(fed.satiety).toBe(79)
    expect(fed.satietyUpdatedAt).toBe(localTime(15, 23, 20))

    expect(getCurrentNeeds(fed, localTime(15, 23, 40) - 1).satiety).toBe(79)
    expect(getCurrentNeeds(fed, localTime(15, 23, 40)).satiety).toBe(78)
  })

  it('al mimar justo después de las 23:00 conserva el resto aunque cruce la frontera', () => {
    const state = makeNeedsState({
      happiness: 50,
      happinessUpdatedAt: localTime(15, 22, 50),
    })

    // 10 min de día + 30 de noche = 25 min de día: pierde 1 punto, que se cumple a las 23:20
    const petted = pet(state, localTime(15, 23, 30))
    expect(petted.happiness).toBe(73)
    expect(petted.happinessUpdatedAt).toBe(localTime(15, 23, 20))
    expect(Number.isInteger(petted.happinessUpdatedAt)).toBe(true)
  })

  it('la noche del cambio de hora cuenta lo que dura de verdad (7 h en primavera en España)', () => {
    const nightStart = new Date(2026, 2, 28, 23, 0, 0, 0).getTime()
    const nightEnd = new Date(2026, 2, 29, 7, 0, 0, 0).getTime()
    const realNightMs = nightEnd - nightStart
    const expectedLost = Math.floor(
      realNightMs / NIGHT_DECAY_DIVISOR / NEED_DECAY_INTERVAL_MS.happiness,
    )

    expect(getCurrentNeeds(fullAt(nightStart), nightEnd).happiness).toBe(
      MAX_NEED - expectedLost,
    )
  })

  it('cuenta igual aunque la criatura esté despierta: solo depende de la hora', () => {
    const state = fullAt(localTime(15, 23))
    const awake = calculateMood(getCurrentNeeds(state, localTime(16, 1)), {
      isNight: true,
      awakeAtNight: true,
    })

    expect(awake.sleeping).toBe(false)
    expect(getCurrentNeeds(state, localTime(16, 1))).toEqual({
      satiety: 94,
      hygiene: 96,
      happiness: 97,
    })
  })

  it('aun así, entrando a las 10:00 y a las 22:00 con solo un mimo, acaba triste', () => {
    const start = localTime(15, 0)
    let state = fullAt(start)
    let lowest = MAX_NEED

    for (let minute = 0; minute <= 7 * 24 * 60; minute += 1) {
      const now = start + minute * MINUTE_MS
      const hour = (minute % (24 * 60)) / 60
      // Se mide antes de mimar: es lo que se ve al abrir la app
      lowest = Math.min(lowest, getCurrentNeeds(state, now).happiness)
      if (hour === 10 || hour === 22) {
        state = pet(state, now)
      }
    }

    expect(lowest).toBeLessThan(LOW_NEED_THRESHOLD)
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

    // 6 h 15 min sin cuidados: higiene 24 (< 25) antes que saciedad (38) y felicidad (82) -> sucia
    const t1 = t0 + 6 * HOUR_MS + 15 * MINUTE_MS
    expect(getCurrentNeeds(state, t1)).toEqual({
      satiety: 38,
      hygiene: 24,
      happiness: 82,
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
      happiness: 75,
    })
    expect(getCreaturePose(calculateMood(getCurrentNeeds(state, t2)))).toBe(
      'hungry',
    )

    // En t2: dos comidas y un mimo (75 + 24 = 99, conserva sus 10 min de resto: 500 min) -> contenta
    state = feed(state, t2)
    state = feed(state, t2)
    state = pet(state, t2)
    expect(getCurrentNeeds(state, t2)).toEqual({
      satiety: 84,
      hygiene: 91,
      happiness: 99,
    })
    expect(getCreaturePose(calculateMood(getCurrentNeeds(state, t2)))).toBe(
      'happy',
    )

    // 30 min después: felicidad ha perdido 2 puntos (97) y al mimar llega al tope de 100 -> sigue contenta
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
