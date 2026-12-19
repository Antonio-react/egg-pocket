import { describe, expect, it } from 'vitest'
import { createCreature, hatchCreature } from '../game/creature.ts'
import { isHatched } from '../game/egg.ts'
import {
  getCurrentNeeds,
  getPetCooldownRemainingMs,
  pet,
} from '../game/needs.ts'
import type { SaveData } from '../game/types.ts'
import { advanceTime, clearPetCooldown } from './timeTravel.ts'

const NOW = 1_800_000_000_000
const HOUR = 60 * 60 * 1000

function saveWith(creature: SaveData['creature']): SaveData {
  return { version: 1, playerName: 'Ana', lastVisitAt: NOW, creature }
}

describe('advanceTime', () => {
  it('sin criatura solo mueve la última visita', () => {
    const save = saveWith(null)

    expect(advanceTime(save, HOUR)).toEqual({
      ...save,
      lastVisitAt: NOW - HOUR,
    })
  })

  it('una hora después, el huevo recién elegido ya puede abrirse', () => {
    const save = saveWith(createCreature('c1', 'squirtle', NOW))
    const egg = advanceTime(save, HOUR).creature?.egg

    expect(egg).toBeTruthy()
    expect(egg && isHatched(egg, NOW)).toBe(true)
  })

  it('mueve también el último calor, así que el fuego se apaga igual que con el tiempo', () => {
    const creature = createCreature('c1', 'squirtle', NOW)
    const warmed = {
      ...creature,
      egg: { hatchAt: NOW + HOUR, lastWarmedAt: NOW },
    }
    const egg = advanceTime(saveWith(warmed), HOUR).creature?.egg

    // Con el fuego ya apagado, el premio cuenta: nace justo a la hora guardada.
    expect(egg?.lastWarmedAt).toBe(NOW - HOUR)
    expect(egg && isHatched(egg, NOW - 1)).toBe(false)
    expect(egg && isHatched(egg, NOW)).toBe(true)
  })

  it('con la criatura nacida, las necesidades bajan como si hubieran pasado esas horas', () => {
    const born = hatchCreature(
      createCreature('c1', 'squirtle', NOW - HOUR),
      NOW,
    )
    const later = advanceTime(saveWith(born), 12 * HOUR).creature

    expect(later && getCurrentNeeds(later.needs, NOW)).toEqual(
      getCurrentNeeds(born.needs, NOW + 12 * HOUR),
    )
  })

  it('mueve la espera de Mimar y la energía', () => {
    const born = hatchCreature(
      createCreature('c1', 'squirtle', NOW - HOUR),
      NOW,
    )
    const petted = {
      ...born,
      needs: pet({ ...born.needs, happiness: 50 }, NOW),
    }
    const later = advanceTime(saveWith(petted), 10 * 60 * 1000).creature

    expect(later && getPetCooldownRemainingMs(later.needs, NOW)).toBe(
      20 * 60 * 1000,
    )
    expect(later?.energy.updatedAt).toBe(
      petted.energy.updatedAt - 10 * 60 * 1000,
    )
  })
})

describe('clearPetCooldown', () => {
  it('deja Mimar disponible al momento', () => {
    const born = hatchCreature(
      createCreature('c1', 'squirtle', NOW - HOUR),
      NOW,
    )
    const petted = {
      ...born,
      needs: pet({ ...born.needs, happiness: 50 }, NOW),
    }
    const cleared = clearPetCooldown(saveWith(petted)).creature

    expect(cleared && getPetCooldownRemainingMs(cleared.needs, NOW)).toBe(0)
  })

  it('sin criatura no cambia nada', () => {
    const save = saveWith(null)

    expect(clearPetCooldown(save)).toBe(save)
  })
})
