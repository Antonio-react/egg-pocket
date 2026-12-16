import { describe, expect, it } from 'vitest'
import { createCreature, hatchCreature } from './creature.ts'
import { HATCH_DURATION_MS } from './egg.ts'
import { createInitialNeeds, getCurrentNeeds } from './needs.ts'

const NOW = 1_700_000_000_000

describe('createCreature', () => {
  it('crea una criatura de la especie elegida, con el nombre de la especie', () => {
    const creature = createCreature('creature-1', 'squirtle', NOW)

    expect(creature.id).toBe('creature-1')
    expect(creature.speciesId).toBe('squirtle')
    expect(creature.nickname).toBe('Squirtle')
  })

  it('empieza como bebé, en el nivel 1 y sin experiencia', () => {
    const creature = createCreature('creature-1', 'charmander', NOW)

    expect(creature.stage).toBe(1)
    expect(creature.level).toBe(1)
    expect(creature.xp).toBe(0)
  })

  it('empieza dentro de un huevo que nace en una hora', () => {
    const creature = createCreature('creature-1', 'charmander', NOW)

    expect(creature.egg).toEqual({
      hatchAt: NOW + HATCH_DURATION_MS,
      lastWarmedAt: null,
    })
  })

  it('empieza con las necesidades iniciales y 5 puntos de energía', () => {
    const creature = createCreature('creature-1', 'charmander', NOW)

    expect(creature.needs).toEqual(createInitialNeeds(NOW))
    expect(creature.energy).toEqual({ current: 5, updatedAt: NOW })
  })

  it('empieza sin entrenamiento ni movimientos', () => {
    const creature = createCreature('creature-1', 'charmander', NOW)

    expect(creature.trainingPoints).toEqual({
      hp: 0,
      attack: 0,
      defense: 0,
      speed: 0,
    })
    expect(creature.moveIds).toEqual([])
  })
})

describe('hatchCreature', () => {
  const creature = createCreature('creature-1', 'charmander', NOW)

  it('sale del huevo y conserva todo lo demás', () => {
    const hatchedAt = NOW + HATCH_DURATION_MS

    expect(hatchCreature(creature, hatchedAt)).toEqual({
      ...creature,
      egg: null,
      needs: createInitialNeeds(hatchedAt),
    })
  })

  it('nace con las necesidades iniciales aunque el huevo lleve horas esperando', () => {
    const hatchedAt = NOW + 8 * HATCH_DURATION_MS
    const hatched = hatchCreature(creature, hatchedAt)

    expect(getCurrentNeeds(hatched.needs, hatchedAt)).toEqual({
      satiety: 75,
      hygiene: 49,
      happiness: 100,
    })
  })

  it('no cambia nada si el huevo todavía no está listo', () => {
    expect(hatchCreature(creature, NOW + HATCH_DURATION_MS - 1)).toBe(creature)
  })

  it('no vuelve a poner las necesidades si ya había nacido', () => {
    const hatched = hatchCreature(creature, NOW + HATCH_DURATION_MS)

    expect(hatchCreature(hatched, NOW + 5 * HATCH_DURATION_MS)).toBe(hatched)
  })
})
