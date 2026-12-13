import { describe, expect, it } from 'vitest'
import { HATCH_DURATION_MS, createEgg, isHatched } from './egg.ts'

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
