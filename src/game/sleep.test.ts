import { describe, expect, it } from 'vitest'
import type { Needs } from './types.ts'
import {
  PEEK_DURATION_MS,
  STAY_AWAKE_MS,
  canWakeUp,
  isAsleep,
  isSleepTime,
  planCareStart,
  touchCreature,
} from './sleep.ts'

/** Hora local concreta, para que la noche no dependa de la zona horaria de quien pasa los tests. */
function at(hour: number, minute = 0): number {
  return new Date(2026, 11, 18, hour, minute).getTime()
}

const DAY = at(12)
const NIGHT = at(23)

const FINE: Needs = { satiety: 80, hygiene: 80, happiness: 80 }
const HUNGRY: Needs = { ...FINE, satiety: 10 }
const DIRTY: Needs = { ...FINE, hygiene: 10 }
const SAD: Needs = { ...FINE, happiness: 10 }

describe('constantes de dormir', () => {
  it('coinciden con el documento de diseño (5 min despierta, ojo abierto 2 s)', () => {
    expect(STAY_AWAKE_MS).toBe(5 * 60 * 1000)
    expect(PEEK_DURATION_MS).toBe(2000)
  })
})

describe('isSleepTime', () => {
  it('de día y con energía no es hora de dormir', () => {
    expect(isSleepTime(DAY, 5)).toBe(false)
  })

  it('de noche es hora de dormir', () => {
    expect(isSleepTime(NIGHT, 5)).toBe(true)
  })

  it('sin energía es hora de dormir aunque sea de día', () => {
    expect(isSleepTime(DAY, 0)).toBe(true)
  })
})

describe('canWakeUp', () => {
  it('se despierta si le queda energía', () => {
    expect(canWakeUp(FINE, 1)).toBe(true)
  })

  it('sin energía y con todo bien, no se despierta', () => {
    expect(canWakeUp(FINE, 0)).toBe(false)
  })

  it('sin energía se despierta si tiene hambre, está sucia o está triste', () => {
    expect(canWakeUp(HUNGRY, 0)).toBe(true)
    expect(canWakeUp(DIRTY, 0)).toBe(true)
    expect(canWakeUp(SAD, 0)).toBe(true)
  })

  it('una necesidad justo en 25 no cuenta como baja', () => {
    expect(canWakeUp({ ...FINE, satiety: 25 }, 0)).toBe(false)
  })
})

describe('isAsleep', () => {
  it('de día no duerme', () => {
    expect(isAsleep(DAY, 5, null)).toBe(false)
  })

  it('de noche duerme si nadie la ha despertado', () => {
    expect(isAsleep(NIGHT, 5, null)).toBe(true)
  })

  it('de noche sigue despierta hasta que se acaban sus 5 minutos', () => {
    const awakeUntil = NIGHT + STAY_AWAKE_MS

    expect(isAsleep(NIGHT + STAY_AWAKE_MS - 1, 5, awakeUntil)).toBe(false)
    expect(isAsleep(NIGHT + STAY_AWAKE_MS, 5, awakeUntil)).toBe(true)
  })
})

describe('touchCreature', () => {
  it('dormida y con energía: abre un ojo y se queda despierta 5 minutos', () => {
    const result = touchCreature({
      now: NIGHT,
      needs: FINE,
      energy: 5,
      awakeUntil: null,
    })

    expect(result).toEqual({
      peekUntil: NIGHT + PEEK_DURATION_MS,
      awakeUntil: NIGHT + PEEK_DURATION_MS + STAY_AWAKE_MS,
    })
  })

  it('dormida, sin energía y con todo bien: abre un ojo y sigue durmiendo', () => {
    const result = touchCreature({
      now: NIGHT,
      needs: FINE,
      energy: 0,
      awakeUntil: null,
    })

    expect(result).toEqual({
      peekUntil: NIGHT + PEEK_DURATION_MS,
      awakeUntil: null,
    })
  })

  it('dormida, sin energía pero con hambre: se despierta para que se la pueda atender', () => {
    const result = touchCreature({
      now: NIGHT,
      needs: HUNGRY,
      energy: 0,
      awakeUntil: null,
    })

    expect(result.awakeUntil).toBe(NIGHT + PEEK_DURATION_MS + STAY_AWAKE_MS)
  })

  it('despierta de noche: cada toque reinicia sus 5 minutos, sin abrir el ojo otra vez', () => {
    const now = NIGHT + 60_000
    const result = touchCreature({
      now,
      needs: FINE,
      energy: 5,
      awakeUntil: NIGHT + STAY_AWAKE_MS,
    })

    expect(result).toEqual({ peekUntil: null, awakeUntil: now + STAY_AWAKE_MS })
  })

  it('de día y con energía no duerme: tocarla no cambia nada', () => {
    expect(
      touchCreature({ now: DAY, needs: FINE, energy: 5, awakeUntil: null }),
    ).toEqual({ peekUntil: null, awakeUntil: null })
  })
})

describe('planCareStart', () => {
  it('de día el cuidado empieza enseguida', () => {
    expect(
      planCareStart({
        now: DAY,
        needs: FINE,
        energy: 5,
        awakeUntil: null,
        peekUntil: null,
      }),
    ).toEqual({ startAt: DAY, peekUntil: null, awakeUntil: null })
  })

  it('dormida: primero abre un ojo 2 s, como al tocarla, y luego empieza el cuidado', () => {
    expect(
      planCareStart({
        now: NIGHT,
        needs: FINE,
        energy: 5,
        awakeUntil: null,
        peekUntil: null,
      }),
    ).toEqual({
      startAt: NIGHT + PEEK_DURATION_MS,
      peekUntil: NIGHT + PEEK_DURATION_MS,
      awakeUntil: NIGHT + PEEK_DURATION_MS + STAY_AWAKE_MS,
    })
  })

  it('recién nacida de noche: está despierta, así que empieza enseguida, aunque la acaben de tocar', () => {
    for (const peekUntil of [null, NIGHT + PEEK_DURATION_MS]) {
      expect(
        planCareStart({
          now: NIGHT,
          needs: FINE,
          energy: 5,
          awakeUntil: null,
          peekUntil,
          justHatched: true,
        }),
      ).toEqual({ startAt: NIGHT, peekUntil: null, awakeUntil: null })
    }
  })

  it('despierta de noche: empieza enseguida y reinicia sus 5 minutos', () => {
    const now = NIGHT + 60_000
    expect(
      planCareStart({
        now,
        needs: FINE,
        energy: 5,
        awakeUntil: NIGHT + STAY_AWAKE_MS,
        peekUntil: null,
      }),
    ).toEqual({
      startAt: now,
      peekUntil: null,
      awakeUntil: now + STAY_AWAKE_MS,
    })
  })

  it('si ya tenía el ojo abierto por un toque, espera a que acabe sin volver a empezar', () => {
    const peekUntil = NIGHT + PEEK_DURATION_MS
    const awakeUntil = peekUntil + STAY_AWAKE_MS
    expect(
      planCareStart({
        now: NIGHT + 500,
        needs: FINE,
        energy: 5,
        awakeUntil,
        peekUntil,
      }),
    ).toEqual({ startAt: peekUntil, peekUntil, awakeUntil })
  })

  it('con el ojo abierto, sin energía y con todo bien: espera igual y no la deja despierta', () => {
    const peekUntil = NIGHT + PEEK_DURATION_MS
    expect(
      planCareStart({
        now: NIGHT + 500,
        needs: FINE,
        energy: 0,
        awakeUntil: null,
        peekUntil,
      }),
    ).toEqual({ startAt: peekUntil, peekUntil, awakeUntil: null })
  })

  it('sin energía y con todo bien: también abre el ojo antes de cuidarla, y al acabar volverá a dormirse', () => {
    expect(
      planCareStart({
        now: NIGHT,
        needs: FINE,
        energy: 0,
        awakeUntil: null,
        peekUntil: null,
      }),
    ).toEqual({
      startAt: NIGHT + PEEK_DURATION_MS,
      peekUntil: NIGHT + PEEK_DURATION_MS,
      awakeUntil: null,
    })
  })

  it('un ojo abierto que ya terminó no hace esperar', () => {
    const now = NIGHT + 60_000
    expect(
      planCareStart({
        now,
        needs: FINE,
        energy: 5,
        awakeUntil: NIGHT + PEEK_DURATION_MS + STAY_AWAKE_MS,
        peekUntil: NIGHT + PEEK_DURATION_MS,
      }).startAt,
    ).toBe(now)
  })
})
