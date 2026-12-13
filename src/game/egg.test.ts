import { describe, expect, it } from 'vitest'
import {
  HATCH_DURATION_MS,
  WARM_REDUCTION_MS,
  createEgg,
  isHatched,
  warmEgg,
  canWarm,
  WARM_COOLDOWN_MS,
} from './egg.ts'

const NOW = 1_000_000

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

    expect(result).toEqual(egg)
  })

  it('no cambia el huevo si ya ha eclosionado', () => {
    const egg = createEgg(NOW)

    const result = warmEgg(egg, NOW + 2 * HATCH_DURATION_MS)

    expect(result).toEqual(egg)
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
