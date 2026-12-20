import { describe, expect, it } from 'vitest'
import {
  HATCH_DURATION_MS,
  WARM_REDUCTION_MS,
  createEgg,
  isHatched,
  warmEgg,
  canWarm,
  WARM_COOLDOWN_MS,
  getTimeUntilHatchMs,
  getWarmCooldownRemainingMs,
  getHatchCountdownStage,
  HATCH_SOON_MS,
  HATCH_IMMINENT_MS,
} from './egg.ts'

const NOW = 1_000_000
const MINUTE = 60 * 1000
const DAY = 24 * 60 * MINUTE

describe('createEgg', () => {
  it('crea un huevo que eclosiona 1 hora después y sin calor previo', () => {
    const egg = createEgg(NOW)

    expect(egg.hatchAt).toBe(NOW + HATCH_DURATION_MS)
    expect(egg.lastWarmedAt).toBe(null)
  })
})

describe('isHatched', () => {
  it('no ha eclosionado justo al crearse', () => {
    const egg = createEgg(NOW)

    expect(isHatched(egg, NOW)).toBe(false)
  })

  it('ha eclosionado cuando ya ha pasado de sobra la hora de eclosión', () => {
    const egg = createEgg(NOW)

    expect(isHatched(egg, NOW + 2 * HATCH_DURATION_MS)).toBe(true)
  })

  it('ha eclosionado justo a la hora de eclosión', () => {
    const egg = createEgg(NOW)

    expect(isHatched(egg, egg.hatchAt)).toBe(true)
  })

  it('no ha eclosionado un milisegundo antes de la hora de eclosión', () => {
    const egg = createEgg(NOW)

    expect(isHatched(egg, egg.hatchAt - 1)).toBe(false)
  })
})

describe('warmEgg', () => {
  it('adelanta la eclosión 5 minutos y guarda cuándo se dio calor', () => {
    const egg = createEgg(NOW)
    const warmedAt = NOW + 1000
    const warmed = warmEgg(egg, warmedAt)

    expect(warmed.hatchAt).toBe(egg.hatchAt - WARM_REDUCTION_MS)
    expect(warmed.lastWarmedAt).toBe(warmedAt)
  })

  it('no modifica el huevo original', () => {
    const egg = createEgg(NOW)
    const originalHatchAt = egg.hatchAt

    warmEgg(egg, NOW + 1000)

    expect(egg.hatchAt).toBe(originalHatchAt)
    expect(egg.lastWarmedAt).toBe(null)
  })

  it('no cambia el huevo si todavía no han pasado 10 minutos desde el último calor', () => {
    const warmedAt = NOW + 1000
    const egg = warmEgg(createEgg(NOW), warmedAt)

    const result = warmEgg(egg, warmedAt + WARM_COOLDOWN_MS - 1)

    expect(result).toBe(egg)
  })

  it('no cambia el huevo si ya ha eclosionado', () => {
    const egg = createEgg(NOW)

    const result = warmEgg(egg, NOW + 2 * HATCH_DURATION_MS)

    expect(result).toBe(egg)
  })

  it('vuelve a adelantar 5 minutos y actualiza lastWarmedAt cuando pasan exactamente 10 minutos', () => {
    const firstWarmedAt = NOW + 1000
    const egg = warmEgg(createEgg(NOW), firstWarmedAt)
    const secondWarmedAt = firstWarmedAt + WARM_COOLDOWN_MS

    const result = warmEgg(egg, secondWarmedAt)

    expect(result.hatchAt).toBe(egg.hatchAt - WARM_REDUCTION_MS)
    expect(result.lastWarmedAt).toBe(secondWarmedAt)
  })

  it('con tiempo de sobra, nace 5 minutos antes que sin calor', () => {
    const original = createEgg(NOW)
    const egg = warmEgg(original, NOW)
    const newHatchAt = original.hatchAt - WARM_REDUCTION_MS

    expect(isHatched(egg, newHatchAt - 1)).toBe(false)
    expect(isHatched(egg, newHatchAt)).toBe(true)
  })

  it('si faltan 12 minutos, nace a los 8: con el fuego, el tiempo corre 1,5 veces más deprisa', () => {
    const original = createEgg(NOW)
    const warmedAt = original.hatchAt - 12 * MINUTE
    const egg = warmEgg(original, warmedAt)

    expect(isHatched(egg, warmedAt + 8 * MINUTE - 1)).toBe(false)
    expect(isHatched(egg, warmedAt + 8 * MINUTE)).toBe(true)
  })

  it('si faltan 6 minutos, nace a los 4', () => {
    const original = createEgg(NOW)
    const warmedAt = original.hatchAt - 6 * MINUTE
    const egg = warmEgg(original, warmedAt)

    expect(isHatched(egg, warmedAt + 4 * MINUTE - 1)).toBe(false)
    expect(isHatched(egg, warmedAt + 4 * MINUTE)).toBe(true)
  })

  it('no se puede dar calor justo a la hora de eclosión', () => {
    const egg = createEgg(NOW)

    expect(canWarm(egg, egg.hatchAt)).toBe(false)
    expect(warmEgg(egg, egg.hatchAt)).toBe(egg)
  })
})

describe('canWarm', () => {
  it('permite dar calor a un huevo al que nunca se le ha dado', () => {
    const egg = createEgg(NOW)

    expect(canWarm(egg, NOW)).toBe(true)
  })

  it('no permite dar calor antes de que pasen 10 minutos desde el último calor', () => {
    const warmedAt = NOW + 1000
    const egg = { ...createEgg(NOW), lastWarmedAt: warmedAt }

    expect(canWarm(egg, warmedAt + WARM_COOLDOWN_MS - 1)).toBe(false)
  })

  it('permite dar calor cuando pasan exactamente 10 minutos', () => {
    const warmedAt = NOW + 1000
    const egg = { ...createEgg(NOW), lastWarmedAt: warmedAt }

    expect(canWarm(egg, warmedAt + WARM_COOLDOWN_MS)).toBe(true)
  })

  it('no permite dar calor a un huevo que ya ha eclosionado', () => {
    const egg = createEgg(NOW)

    expect(canWarm(egg, NOW + 2 * HATCH_DURATION_MS)).toBe(false)
  })
})

describe('getTimeUntilHatchMs', () => {
  it('al crearse faltan 60 minutos', () => {
    const egg = createEgg(NOW)

    expect(getTimeUntilHatchMs(egg, NOW)).toBe(HATCH_DURATION_MS)
  })

  it('cuenta el tiempo que ya ha pasado', () => {
    const egg = createEgg(NOW)

    expect(getTimeUntilHatchMs(egg, NOW + 1000)).toBe(HATCH_DURATION_MS - 1000)
  })

  it('al dar calor la cuenta no salta: sigue donde estaba', () => {
    const egg = warmEgg(createEgg(NOW), NOW)

    expect(getTimeUntilHatchMs(egg, NOW)).toBe(HATCH_DURATION_MS)
  })

  it('mientras arde el fuego baja 1,5 veces más deprisa: 1 minuto real quita 1,5', () => {
    const egg = warmEgg(createEgg(NOW), NOW)

    expect(getTimeUntilHatchMs(egg, NOW + MINUTE)).toBe(
      HATCH_DURATION_MS - 1.5 * MINUTE,
    )
    expect(getTimeUntilHatchMs(egg, NOW + 5 * MINUTE)).toBe(
      HATCH_DURATION_MS - 7.5 * MINUTE,
    )
  })

  it('cuando se apaga el fuego ha quitado 15 minutos en 10, y vuelve a bajar normal', () => {
    const egg = warmEgg(createEgg(NOW), NOW)
    const fireOutAt = NOW + WARM_COOLDOWN_MS

    expect(getTimeUntilHatchMs(egg, fireOutAt)).toBe(
      HATCH_DURATION_MS - 15 * MINUTE,
    )
    expect(getTimeUntilHatchMs(egg, fireOutAt + MINUTE)).toBe(
      HATCH_DURATION_MS - 16 * MINUTE,
    )
  })

  it('la cuenta nunca sube, ni al apagarse el fuego', () => {
    const egg = warmEgg(createEgg(NOW), NOW)
    let previous = getTimeUntilHatchMs(egg, NOW)
    for (let t = NOW; t <= NOW + 2 * WARM_COOLDOWN_MS; t += 997) {
      const current = getTimeUntilHatchMs(egg, t)
      expect(current).toBeLessThanOrEqual(previous)
      previous = current
    }
  })

  it('si el huevo nace con el fuego encendido, la cuenta llega a 0 a la vez', () => {
    const original = createEgg(NOW)
    const warmedAt = original.hatchAt - 12 * MINUTE
    const egg = warmEgg(original, warmedAt)

    expect(getTimeUntilHatchMs(egg, warmedAt + 7 * MINUTE)).toBe(1.5 * MINUTE)
    expect(getTimeUntilHatchMs(egg, warmedAt + 8 * MINUTE - 1)).toBeGreaterThan(
      0,
    )
    expect(getTimeUntilHatchMs(egg, warmedAt + 8 * MINUTE)).toBe(0)
  })

  it('devuelve 0 a la hora de eclosión y después, nunca un número negativo', () => {
    const egg = createEgg(NOW)

    expect(getTimeUntilHatchMs(egg, egg.hatchAt)).toBe(0)
    expect(getTimeUntilHatchMs(egg, egg.hatchAt + 1000)).toBe(0)
  })
})

describe('getHatchCountdownStage', () => {
  /** Instante en que a un huevo recién creado le falta `left` para nacer. */
  const at = (left: number) => NOW + HATCH_DURATION_MS - left

  it('con más de 15 minutos por delante, la cuenta es normal', () => {
    const egg = createEgg(NOW)

    expect(getHatchCountdownStage(egg, NOW)).toEqual({ phase: 'normal' })
    expect(getHatchCountdownStage(egg, at(15 * MINUTE + 1))).toEqual({
      phase: 'normal',
    })
  })

  it('en los últimos 15 minutos avisa de que falta poco', () => {
    const egg = createEgg(NOW)

    expect(getHatchCountdownStage(egg, at(15 * MINUTE))).toEqual({
      phase: 'soon',
    })
    expect(getHatchCountdownStage(egg, at(5 * MINUTE + 1))).toEqual({
      phase: 'soon',
    })
  })

  it('en los últimos 5 minutos dice en qué minuto está, de 5 a 1', () => {
    const egg = createEgg(NOW)

    expect(getHatchCountdownStage(egg, at(5 * MINUTE))).toEqual({
      phase: 'imminent',
      minutesLeft: 5,
    })
    expect(getHatchCountdownStage(egg, at(4 * MINUTE + 1))).toEqual({
      phase: 'imminent',
      minutesLeft: 5,
    })
    expect(getHatchCountdownStage(egg, at(4 * MINUTE))).toEqual({
      phase: 'imminent',
      minutesLeft: 4,
    })
    expect(getHatchCountdownStage(egg, at(1))).toEqual({
      phase: 'imminent',
      minutesLeft: 1,
    })
  })

  it('usa la cuenta que se ve: con el fuego encendido llega antes a los tramos', () => {
    // Con 16 minutos por delante se enciende el fuego: en 40 s reales baja 1 minuto.
    // Sin fuego faltarían 15:20, todavía normal; con fuego faltan 15:00.
    const warmedAt = at(16 * MINUTE)
    const egg = warmEgg(createEgg(NOW), warmedAt)

    expect(getHatchCountdownStage(egg, warmedAt + 40 * 1000)).toEqual({
      phase: 'soon',
    })
  })

  it('cuando ya ha nacido, la cuenta vuelve a ser normal', () => {
    const egg = createEgg(NOW)

    expect(getHatchCountdownStage(egg, egg.hatchAt)).toEqual({
      phase: 'normal',
    })
  })

  it('cambia de minuto justo al pasar cada minuto entero', () => {
    const egg = createEgg(NOW)

    for (const minutes of [5, 4, 3, 2, 1]) {
      expect(getHatchCountdownStage(egg, at(minutes * MINUTE))).toEqual({
        phase: 'imminent',
        minutesLeft: minutes,
      })
    }
    for (const minutes of [4, 3, 2, 1]) {
      expect(getHatchCountdownStage(egg, at(minutes * MINUTE + 1))).toEqual({
        phase: 'imminent',
        minutesLeft: minutes + 1,
      })
    }
  })

  it('con 1 milisegundo por delante sigue en el último minuto, y al nacer es normal', () => {
    const egg = createEgg(NOW)

    expect(getHatchCountdownStage(egg, egg.hatchAt - 1)).toEqual({
      phase: 'imminent',
      minutesLeft: 1,
    })
    expect(getHatchCountdownStage(egg, egg.hatchAt)).toEqual({
      phase: 'normal',
    })
    expect(getHatchCountdownStage(egg, egg.hatchAt + DAY)).toEqual({
      phase: 'normal',
    })
  })

  it('con el fuego encendido, el minuto también sale de la cuenta que se ve', () => {
    // Con 6 minutos se enciende el fuego: en 1 minuto real faltan 4:30.
    const warmedAt = at(6 * MINUTE)
    const egg = warmEgg(createEgg(NOW), warmedAt)

    expect(getHatchCountdownStage(egg, warmedAt + MINUTE)).toEqual({
      phase: 'imminent',
      minutesLeft: 5,
    })
    // A los 2 minutos reales faltan 3:00.
    expect(getHatchCountdownStage(egg, warmedAt + 2 * MINUTE)).toEqual({
      phase: 'imminent',
      minutesLeft: 3,
    })
  })

  it('el tramo nunca vuelve atrás, con fuego y sin fuego', () => {
    const order = { normal: 0, soon: 1, imminent: 2 }
    const cold = createEgg(NOW)
    // Fuego encendido con 20 minutos por delante: se apaga a mitad de la cuenta.
    const warm = warmEgg(createEgg(NOW), at(20 * MINUTE))

    for (const egg of [cold, warm]) {
      let previous = getHatchCountdownStage(egg, at(20 * MINUTE))
      for (let t = at(20 * MINUTE); t < egg.hatchAt; t += 997) {
        const current = getHatchCountdownStage(egg, t)
        expect(order[current.phase]).toBeGreaterThanOrEqual(
          order[previous.phase],
        )
        if (current.phase === 'imminent' && previous.phase === 'imminent') {
          expect(current.minutesLeft).toBeLessThanOrEqual(previous.minutesLeft)
        }
        previous = current
      }
    }
  })

  it('coincide con la cuenta que se ve en cualquier momento', () => {
    const egg = warmEgg(createEgg(NOW), at(14 * MINUTE))

    for (let t = NOW; t <= egg.hatchAt + MINUTE; t += 7919) {
      const left = getTimeUntilHatchMs(egg, t)
      const stage = getHatchCountdownStage(egg, t)
      if (left <= 0 || left > 15 * MINUTE) expect(stage.phase).toBe('normal')
      else if (left > 5 * MINUTE) expect(stage.phase).toBe('soon')
      else
        expect(stage).toEqual({
          phase: 'imminent',
          minutesLeft: Math.ceil(left / MINUTE),
        })
    }
  })

  it('no cambia el huevo', () => {
    const egg = warmEgg(createEgg(NOW), at(3 * MINUTE))
    const copy = { ...egg }

    getHatchCountdownStage(egg, at(2 * MINUTE))

    expect(egg).toEqual(copy)
  })

  it('los tramos son de 15 y 5 minutos, como en el documento de diseño', () => {
    expect(HATCH_SOON_MS).toBe(15 * MINUTE)
    expect(HATCH_IMMINENT_MS).toBe(5 * MINUTE)
  })
})

describe('getWarmCooldownRemainingMs', () => {
  it('devuelve 0 si nunca se le ha dado calor', () => {
    const egg = createEgg(NOW)

    expect(getWarmCooldownRemainingMs(egg, NOW)).toBe(0)
  })

  it('justo después de dar calor faltan los 10 minutos enteros', () => {
    const egg = warmEgg(createEgg(NOW), NOW)

    expect(getWarmCooldownRemainingMs(egg, NOW)).toBe(WARM_COOLDOWN_MS)
  })

  it('cuenta el tiempo que ya ha pasado desde el último calor', () => {
    const egg = warmEgg(createEgg(NOW), NOW)

    expect(getWarmCooldownRemainingMs(egg, NOW + 1000)).toBe(
      WARM_COOLDOWN_MS - 1000,
    )
  })

  it('devuelve 0 cuando pasan exactamente 10 minutos, y después también', () => {
    const egg = warmEgg(createEgg(NOW), NOW)

    expect(getWarmCooldownRemainingMs(egg, NOW + WARM_COOLDOWN_MS)).toBe(0)
    expect(getWarmCooldownRemainingMs(egg, NOW + 2 * WARM_COOLDOWN_MS)).toBe(0)
  })
})

describe('constantes del huevo', () => {
  it('coinciden con el documento de diseño (1 h, 5 min y 10 min)', () => {
    expect(HATCH_DURATION_MS).toBe(60 * 60 * 1000)
    expect(WARM_REDUCTION_MS).toBe(5 * 60 * 1000)
    expect(WARM_COOLDOWN_MS).toBe(10 * 60 * 1000)
  })
})
