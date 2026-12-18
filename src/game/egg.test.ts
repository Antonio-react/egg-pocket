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
  getHatchAt,
} from './egg.ts'

const NOW = 1_000_000
const MINUTE = 60 * 1000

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

  it('el premio llega al apagarse el fuego, no al dar calor', () => {
    const egg = warmEgg(createEgg(NOW), NOW)
    const fireOutAt = NOW + WARM_COOLDOWN_MS

    expect(isHatched(egg, NOW + 1000)).toBe(false)
    expect(getHatchAt(egg)).toBe(NOW + HATCH_DURATION_MS - WARM_REDUCTION_MS)
    expect(fireOutAt).toBeLessThan(getHatchAt(egg))
  })

  it('si faltan entre 10 y 15 minutos, nace justo al apagarse el fuego', () => {
    const original = createEgg(NOW)
    const warmedAt = original.hatchAt - 12 * MINUTE
    const egg = warmEgg(original, warmedAt)
    const fireOutAt = warmedAt + WARM_COOLDOWN_MS

    expect(getHatchAt(egg)).toBe(fireOutAt)
    expect(isHatched(egg, fireOutAt - 1)).toBe(false)
    expect(isHatched(egg, fireOutAt)).toBe(true)
  })

  it('si faltan menos de 10 minutos, nace a su hora: el fuego no llega a apagarse', () => {
    const original = createEgg(NOW)
    const egg = warmEgg(original, original.hatchAt - 8 * MINUTE)

    expect(getHatchAt(egg)).toBe(original.hatchAt)
    expect(isHatched(egg, original.hatchAt - 1)).toBe(false)
    expect(isHatched(egg, original.hatchAt)).toBe(true)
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

  it('mientras arde el fuego no cuenta el premio: baja minuto a minuto', () => {
    const egg = warmEgg(createEgg(NOW), NOW)

    expect(getTimeUntilHatchMs(egg, NOW)).toBe(HATCH_DURATION_MS)
    expect(getTimeUntilHatchMs(egg, NOW + MINUTE)).toBe(
      HATCH_DURATION_MS - MINUTE,
    )
  })

  it('al apagarse el fuego resta los 5 minutos de premio', () => {
    const egg = warmEgg(createEgg(NOW), NOW)
    const fireOutAt = NOW + WARM_COOLDOWN_MS

    expect(getTimeUntilHatchMs(egg, fireOutAt - 1)).toBe(
      HATCH_DURATION_MS - WARM_COOLDOWN_MS + 1,
    )
    expect(getTimeUntilHatchMs(egg, fireOutAt)).toBe(
      HATCH_DURATION_MS - WARM_COOLDOWN_MS - WARM_REDUCTION_MS,
    )
  })

  it('si el huevo nace con el fuego encendido, la cuenta llega a 0 a la vez', () => {
    const original = createEgg(NOW)
    const egg = warmEgg(original, original.hatchAt - 8 * MINUTE)

    expect(getTimeUntilHatchMs(egg, original.hatchAt - MINUTE)).toBe(MINUTE)
    expect(getTimeUntilHatchMs(egg, original.hatchAt)).toBe(0)
  })

  it('si nace justo al apagarse el fuego, la cuenta llega a 0 a la vez', () => {
    const original = createEgg(NOW)
    const warmedAt = original.hatchAt - 12 * MINUTE
    const egg = warmEgg(original, warmedAt)
    const fireOutAt = warmedAt + WARM_COOLDOWN_MS

    expect(getTimeUntilHatchMs(egg, fireOutAt - 1)).toBe(2 * MINUTE + 1)
    expect(getTimeUntilHatchMs(egg, fireOutAt)).toBe(0)
  })

  it('devuelve 0 a la hora de eclosión y después, nunca un número negativo', () => {
    const egg = createEgg(NOW)

    expect(getTimeUntilHatchMs(egg, egg.hatchAt)).toBe(0)
    expect(getTimeUntilHatchMs(egg, egg.hatchAt + 1000)).toBe(0)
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
