import { describe, expect, it } from 'vitest'
import { createCreature } from './creature.ts'
import { HATCH_DURATION_MS } from './egg.ts'
import { createInitialNeeds } from './needs.ts'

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
