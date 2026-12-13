import { describe, expect, it } from 'vitest'
import { HATCH_DURATION_MS, createEgg } from './egg.ts'

const NOW = 1_000_000

describe('createEgg', () => {
  it('crea un huevo que eclosiona 1 hora después y sin calor previo', () => {
    const egg = createEgg(NOW)

    expect(egg.hatchAt).toBe(NOW + HATCH_DURATION_MS)
    expect(egg.lastWarmedAt).toBe(null)
  })
})
