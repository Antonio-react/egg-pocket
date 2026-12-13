import { describe, expect, it } from 'vitest'
import {
  HATCH_DURATION_MS,
  WARM_REDUCTION_MS,
  createEgg,
  isHatched,
  warmEgg,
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
})
