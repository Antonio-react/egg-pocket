import { describe, expect, it } from 'vitest'
import { createCreature, hatchCreature } from '../game/creature.ts'
import { isHatched } from '../game/egg.ts'
import {
  getCurrentNeeds,
  getPetCooldownRemainingMs,
  pet,
} from '../game/needs.ts'
import type { SaveData } from '../game/types.ts'
import {
  advanceTime,
  clearPetCooldown,
  placeTestJuvenile,
  toggleTestStage,
} from './timeTravel.ts'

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

  it('con la criatura nacida, las necesidades bajan como si hubieran pasado esas horas hasta ahora', () => {
    const born = hatchCreature(
      createCreature('c1', 'squirtle', NOW - HOUR),
      NOW,
    )
    const later = advanceTime(saveWith(born), 12 * HOUR).creature

    // Igual que si hubiera nacido 12 horas antes y nadie la hubiera tocado hasta ahora
    const bornEarlier = hatchCreature(
      createCreature('c1', 'squirtle', NOW - 13 * HOUR),
      NOW - 12 * HOUR,
    )
    expect(later && getCurrentNeeds(later.needs, NOW)).toEqual(
      getCurrentNeeds(bornEarlier.needs, NOW),
    )
  })

  it('a las 15:00, «Adelantar 12 horas» cuenta desde las 3:00: de 3:00 a 7:00 a la mitad', () => {
    const at15 = new Date(2026, 0, 15, 15, 0, 0, 0).getTime()
    const born = hatchCreature(
      createCreature('c1', 'squirtle', at15 - HOUR),
      at15,
    )
    const later = advanceTime(
      { ...saveWith(born), lastVisitAt: at15 },
      12 * HOUR,
    ).creature

    // 4 h de noche (como 2 de día) + 8 h de día = 10 h: saciedad 75 - 60,
    // higiene 49 - 40 y felicidad 100 - 30 (sin la noche serían 3, 1 y 64)
    expect(later && getCurrentNeeds(later.needs, at15)).toEqual({
      satiety: 15,
      hygiene: 9,
      happiness: 70,
    })
  })

  it('adelantar unas horas de noche gasta menos que adelantar las mismas horas de día', () => {
    const at7 = new Date(2026, 0, 15, 7, 0, 0, 0).getTime()
    const at15 = new Date(2026, 0, 15, 15, 0, 0, 0).getTime()
    const needsAfter4Hours = (now: number) => {
      const born = hatchCreature(
        createCreature('c1', 'squirtle', now - HOUR),
        now,
      )
      const later = advanceTime(
        { ...saveWith(born), lastVisitAt: now },
        4 * HOUR,
      ).creature
      return later && getCurrentNeeds(later.needs, now)
    }

    // A las 7:00 cuenta de 3:00 a 7:00 (noche); a las 15:00, de 11:00 a 15:00 (día)
    expect(needsAfter4Hours(at7)?.happiness).toBe(94)
    expect(needsAfter4Hours(at15)?.happiness).toBe(88)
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

describe('placeTestJuvenile', () => {
  it.each([
    ['bulbasaur', 'Ivysaur'],
    ['charmander', 'Charmeleon'],
    ['squirtle', 'Wartortle'],
  ] as const)(
    'desde cero, pone la juvenil de %s en la casa con su nombre',
    (speciesId, name) => {
      const empty = { ...saveWith(null), playerName: null, lastVisitAt: null }
      const save = placeTestJuvenile(empty, speciesId, NOW)

      expect(save.playerName).toBe('Pruebas')
      // Visita reciente: sale la casa directamente, sin el saludo de Oak.
      expect(save.lastVisitAt).toBe(NOW)
      expect(save.creature).toMatchObject({
        speciesId,
        stage: 2,
        level: 16,
        nickname: name,
        egg: null,
      })
    },
  )

  it('se puede comer, limpiar y mimar nada más abrirla', () => {
    const { creature } = placeTestJuvenile(saveWith(null), 'charmander', NOW)

    expect(creature && getCurrentNeeds(creature.needs, NOW)).toMatchObject({
      satiety: 60,
      hygiene: 60,
      happiness: 60,
    })
    expect(creature && getPetCooldownRemainingMs(creature.needs, NOW)).toBe(0)
  })

  it('cambia la criatura que hubiera y conserva el nombre del jugador', () => {
    const before = saveWith(createCreature('c1', 'squirtle', NOW))
    const save = placeTestJuvenile(before, 'bulbasaur', NOW)

    expect(save.playerName).toBe('Ana')
    expect(save.creature?.speciesId).toBe('bulbasaur')
  })
})

describe('toggleTestStage', () => {
  it('cambia entre fase 1 y fase 2 actualizando el nombre si era el de por defecto', () => {
    const born = hatchCreature(
      createCreature('c1', 'bulbasaur', NOW - HOUR),
      NOW,
    )
    const juvenile = toggleTestStage(saveWith(born)).creature

    expect(juvenile?.stage).toBe(2)
    expect(juvenile?.nickname).toBe('Ivysaur')

    const back = toggleTestStage(saveWith(juvenile ?? null)).creature
    expect(back?.stage).toBe(1)
    expect(back?.nickname).toBe('Bulbasaur')
  })

  it('conserva el apodo personalizado y no hace nada sin criatura', () => {
    const born = {
      ...hatchCreature(createCreature('c1', 'bulbasaur', NOW - HOUR), NOW),
      nickname: 'Lechuga',
    }
    const juvenile = toggleTestStage(saveWith(born)).creature

    expect(juvenile?.stage).toBe(2)
    expect(juvenile?.nickname).toBe('Lechuga')

    const empty = saveWith(null)
    expect(toggleTestStage(empty)).toBe(empty)
  })
})
