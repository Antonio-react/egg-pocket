import { describe, expect, it } from 'vitest'
import { createEgg } from './egg.ts'
import { describeLowNeeds, getGreetingMessage } from './greeting.ts'
import { createInitialNeeds } from './needs.ts'
import type { Creature, Needs } from './types.ts'
import { GREETING_AFTER_MS } from './visit.ts'

// A las 12:00 (hora local), para que las horas fuera no caigan en la noche,
// en la que las necesidades bajan a la mitad (de 23:00 a 7:00).
const NOW = new Date(2026, 0, 15, 12, 0, 0, 0).getTime()

function makeCreature(
  needs: Partial<Needs> = {},
  overrides: Partial<Creature> = {},
): Creature {
  return {
    id: 'creature-1',
    speciesId: 'charmander',
    nickname: 'Charmander',
    stage: 1,
    level: 1,
    xp: 0,
    egg: null,
    needs: {
      ...createInitialNeeds(NOW),
      satiety: 100,
      hygiene: 100,
      happiness: 100,
      ...needs,
    },
    energy: { current: 5, updatedAt: NOW },
    trainingXp: { hp: 0, attack: 0, defense: 0, speed: 0 },
    trainingPoints: { hp: 0, attack: 0, defense: 0, speed: 0 },
    moveIds: [],
    ...overrides,
  }
}

describe('describeLowNeeds', () => {
  it('devuelve un texto vacío si no hay ninguna necesidad baja', () => {
    expect(describeLowNeeds([])).toBe('')
  })

  it('describe cada necesidad por separado', () => {
    expect(describeLowNeeds(['satiety'])).toBe('tiene hambre')
    expect(describeLowNeeds(['hygiene'])).toBe('necesita un baño')
    expect(describeLowNeeds(['happiness'])).toBe('te ha echado de menos')
  })

  it('une dos necesidades con «y»', () => {
    expect(describeLowNeeds(['satiety', 'hygiene'])).toBe(
      'tiene hambre y necesita un baño',
    )
  })

  it('une tres necesidades con coma y con «y» antes de la última', () => {
    expect(describeLowNeeds(['satiety', 'hygiene', 'happiness'])).toBe(
      'tiene hambre, necesita un baño y te ha echado de menos',
    )
  })
})

describe('getGreetingMessage', () => {
  it('felicita al jugador si la criatura está bien', () => {
    expect(getGreetingMessage('Antonio', makeCreature(), NOW)).toBe(
      '¡Hola, Antonio! Charmander está muy bien. ¡Se nota que lo cuidas!',
    )
  })

  it('avisa de una necesidad baja', () => {
    const creature = makeCreature({ satiety: 10 })

    expect(getGreetingMessage('Antonio', creature, NOW)).toBe(
      '¡Hola, Antonio! Charmander tiene hambre.',
    )
  })

  it('avisa de todas las necesidades bajas a la vez', () => {
    const creature = makeCreature({ satiety: 10, hygiene: 10, happiness: 10 })

    expect(getGreetingMessage('Antonio', creature, NOW)).toBe(
      '¡Hola, Antonio! Charmander tiene hambre, necesita un baño y te ha echado de menos.',
    )
  })

  it('usa el nombre del jugador y el apodo de la criatura', () => {
    const creature = makeCreature({ hygiene: 10 }, { nickname: 'Chispas' })

    expect(getGreetingMessage('Ana María', creature, NOW)).toBe(
      '¡Hola, Ana María! Chispas necesita un baño.',
    )
  })

  it('cuenta el desgaste del tiempo que el jugador ha estado fuera', () => {
    // La saciedad guardada es 40, pero baja 6 por hora: a las 3 horas queda en 22.
    const creature = makeCreature({ satiety: 40 })

    expect(
      getGreetingMessage('Antonio', creature, NOW + GREETING_AFTER_MS),
    ).toBe('¡Hola, Antonio! Charmander tiene hambre.')
  })

  it('avisa de que el huevo se está abriendo, sin hablar de las necesidades', () => {
    const creature = makeCreature({ satiety: 10 }, { egg: createEgg(NOW) })

    expect(
      getGreetingMessage('Antonio', creature, NOW + GREETING_AFTER_MS),
    ).toBe('¡Hola, Antonio! ¡Corre, el huevo se está abriendo!')
  })
})
