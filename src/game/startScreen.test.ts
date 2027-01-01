import { describe, expect, it } from 'vitest'
import { createEgg } from './egg.ts'
import { createInitialNeeds } from './needs.ts'
import {
  getStartScreen,
  isOakScreenOutdated,
  registerVisit,
} from './startScreen.ts'
import type { Creature, SaveData } from './types.ts'
import { GREETING_AFTER_MS } from './visit.ts'

const NOW = 1_700_000_000_000

const CREATURE: Creature = {
  id: 'creature-1',
  speciesId: 'charmander',
  nickname: 'Charmander',
  stage: 1,
  level: 1,
  xp: 0,
  egg: createEgg(NOW),
  needs: createInitialNeeds(NOW),
  energy: { current: 5, updatedAt: NOW },
  trainingXp: { hp: 0, attack: 0, defense: 0, speed: 0 },
  trainingPoints: { hp: 0, attack: 0, defense: 0, speed: 0 },
  moveIds: [],
}

function makeSave(changes: Partial<SaveData> = {}): SaveData {
  return {
    version: 1,
    playerName: 'Antonio',
    lastVisitAt: NOW,
    creature: CREATURE,
    ...changes,
  }
}

describe('getStartScreen', () => {
  it('empieza por la bienvenida si Oak todavía no sabe el nombre', () => {
    const save = makeSave({
      playerName: null,
      lastVisitAt: null,
      creature: null,
    })

    expect(getStartScreen(save, NOW)).toBe('welcome')
  })

  it('va a elegir huevo si hay nombre, pero no criatura', () => {
    const save = makeSave({ creature: null })

    expect(getStartScreen(save, NOW)).toBe('chooseEgg')
  })

  it('no saluda si falta elegir huevo, aunque hayan pasado horas', () => {
    const save = makeSave({ creature: null })

    expect(getStartScreen(save, NOW + GREETING_AFTER_MS)).toBe('chooseEgg')
  })

  it('va directo al juego si han pasado menos de 3 horas', () => {
    expect(getStartScreen(makeSave(), NOW + GREETING_AFTER_MS - 1)).toBe('game')
  })

  it('saluda a partir de las 3 horas', () => {
    expect(getStartScreen(makeSave(), NOW + GREETING_AFTER_MS)).toBe('greeting')
  })

  it('va directo al juego si no se sabe cuándo fue la última visita', () => {
    expect(getStartScreen(makeSave({ lastVisitAt: null }), NOW)).toBe('game')
  })
})

describe('registerVisit', () => {
  it('apunta la visita si se entra directo al juego', () => {
    const later = NOW + GREETING_AFTER_MS - 1

    expect(registerVisit(makeSave(), later)).toEqual(
      makeSave({ lastVisitAt: later }),
    )
  })

  it('no la apunta si Oak va a saludar, porque aún hace falta la anterior', () => {
    const save = makeSave()

    expect(registerVisit(save, NOW + GREETING_AFTER_MS)).toBe(save)
  })

  it('no toca una partida nueva', () => {
    const save = makeSave({
      playerName: null,
      lastVisitAt: null,
      creature: null,
    })

    expect(registerVisit(save, NOW)).toBe(save)
  })
})

describe('isOakScreenOutdated', () => {
  const BORN: Creature = { ...CREATURE, egg: null }

  it('la bienvenida deja de valer cuando ya hay nombre', () => {
    const save = makeSave({ playerName: null, creature: null })

    expect(isOakScreenOutdated('welcome', save, null)).toBe(false)
    expect(
      isOakScreenOutdated('welcome', { ...save, playerName: 'Ana' }, null),
    ).toBe(true)
  })

  it('elegir huevo deja de valer cuando ya hay criatura', () => {
    expect(
      isOakScreenOutdated('chooseEgg', makeSave({ creature: null }), null),
    ).toBe(false)
    expect(isOakScreenOutdated('chooseEgg', makeSave(), null)).toBe(true)
  })

  it('Oak da el huevo mientras sea el elegido en esta pestaña y no haya nacido', () => {
    expect(isOakScreenOutdated('eggIntro', makeSave(), CREATURE.id)).toBe(false)
  })

  it.each([
    ['ya ha nacido', BORN],
    ['en otra pestaña se ha elegido otro', { ...CREATURE, id: 'creature-2' }],
    ['ya no hay criatura', null],
  ])('Oak no da el huevo si %s', (_, creature) => {
    expect(
      isOakScreenOutdated('eggIntro', makeSave({ creature }), CREATURE.id),
    ).toBe(true)
  })

  it('el saludo y el juego siguen valiendo', () => {
    expect(isOakScreenOutdated('greeting', makeSave(), null)).toBe(false)
    expect(
      isOakScreenOutdated('game', makeSave({ creature: BORN }), null),
    ).toBe(false)
  })
})
