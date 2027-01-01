import { describe, expect, it } from 'vitest'
import { createCreature, hatchCreature } from './creature.ts'
import { HATCH_DURATION_MS } from './egg.ts'
import { canEvolve, evolveCreature } from './evolution.ts'
import type { Creature, SpeciesId, Stage } from './types.ts'

const NOW = 1_800_000_000_000

function makeCreature(
  overrides: Partial<Creature> = {},
  speciesId: SpeciesId = 'bulbasaur',
): Creature {
  const inEgg = createCreature('c1', speciesId, NOW)
  return { ...hatchCreature(inEgg, NOW + HATCH_DURATION_MS), ...overrides }
}

describe('canEvolve', () => {
  it.each<[Stage, number, boolean]>([
    [1, 1, false],
    [1, 15, false],
    [1, 16, true],
    [1, 17, true],
    [2, 16, false],
    [2, 35, false],
    [2, 36, true],
    [3, 36, false],
    [3, 69, false],
    [3, 70, true],
    [4, 70, false],
    [4, 100, false],
  ])('en la fase %i y el nivel %i: %s', (stage, level, expected) => {
    for (const speciesId of ['bulbasaur', 'charmander', 'squirtle'] as const) {
      expect(canEvolve(makeCreature({ stage, level }, speciesId))).toBe(
        expected,
      )
    }
  })

  it('dentro del huevo no evoluciona', () => {
    const inEgg = createCreature('c1', 'bulbasaur', NOW)

    expect(canEvolve({ ...inEgg, level: 16 })).toBe(false)
  })
})

describe('evolveCreature', () => {
  it.each<[SpeciesId, string, string, string]>([
    ['bulbasaur', 'Ivysaur', 'Venusaur', 'Mega-Venusaur'],
    ['charmander', 'Charmeleon', 'Charizard', 'Mega-Charizard'],
    ['squirtle', 'Wartortle', 'Blastoise', 'Mega-Blastoise'],
  ])('%s pasa a %s, %s y %s', (speciesId, juvenile, adult, mega) => {
    const second = evolveCreature(makeCreature({ level: 16 }, speciesId))
    expect(second).toMatchObject({ stage: 2, nickname: juvenile })

    const third = evolveCreature({ ...second, level: 36 })
    expect(third).toMatchObject({ stage: 3, nickname: adult })

    const fourth = evolveCreature({ ...third, level: 70 })
    expect(fourth).toMatchObject({ stage: 4, nickname: mega })
  })

  it('solo cambia la fase y el nombre: lo demás sigue igual', () => {
    const creature = makeCreature({
      level: 16,
      xp: 40,
      trainingPoints: { hp: 4, attack: 8, defense: 12, speed: 16 },
      moveIds: ['latigo'],
    })

    expect(evolveCreature(creature)).toEqual({
      ...creature,
      stage: 2,
      nickname: 'Ivysaur',
    })
  })

  it('no modifica la criatura que recibe', () => {
    const creature = makeCreature({ level: 16 })
    const copy = structuredClone(creature)

    evolveCreature(creature)

    expect(creature).toEqual(copy)
  })

  it('si no le toca, devuelve la misma', () => {
    const tooYoung = makeCreature({ level: 15 })
    const alreadyMega = makeCreature({ stage: 4, level: 100 })
    const inEgg = { ...createCreature('c1', 'bulbasaur', NOW), level: 16 }

    expect(evolveCreature(tooYoung)).toBe(tooYoung)
    expect(evolveCreature(alreadyMega)).toBe(alreadyMega)
    expect(evolveCreature(inEgg)).toBe(inEgg)
  })

  it('sube las fases de una en una, para que se vea cada evolución', () => {
    const second = evolveCreature(makeCreature({ level: 70 }))
    expect(second.stage).toBe(2)

    const third = evolveCreature(second)
    expect(third.stage).toBe(3)

    const fourth = evolveCreature(third)
    expect(fourth.stage).toBe(4)
    expect(evolveCreature(fourth)).toBe(fourth)
  })

  it('si tiene un apodo propio, lo conserva', () => {
    const creature = makeCreature({ level: 16, nickname: 'Brotín' })

    expect(evolveCreature(creature)).toMatchObject({
      stage: 2,
      nickname: 'Brotín',
    })
  })
})
