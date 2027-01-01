import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createEgg } from '../../game/egg.ts'
import { createInitialNeeds } from '../../game/needs.ts'
import type { Creature, Needs } from '../../game/types.ts'
import { GREETING_AFTER_MS } from '../../game/visit.ts'
import { GreetingScreen } from './GreetingScreen.tsx'

const NOW = 1_700_000_000_000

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

function renderGreeting(creature: Creature, now = NOW): string {
  return renderToStaticMarkup(
    <GreetingScreen
      playerName="Antonio"
      creature={creature}
      now={now}
      onContinue={() => {}}
    />,
  )
}

describe('GreetingScreen', () => {
  it('muestra a Oak saludando por el nombre, con la caja para seguir', () => {
    const markup = renderGreeting(makeCreature())

    expect(markup).toContain('alt="Profesor Oak"')
    expect(markup).toContain('¡Hola, Antonio! Charmander está muy bien.')
    expect(markup).toContain('<button')
    expect(markup).toContain('Toca para seguir')
  })

  it('muestra a la criatura con el ánimo que tiene', () => {
    expect(renderGreeting(makeCreature())).toContain('charmander-happy')
    expect(renderGreeting(makeCreature({ satiety: 10 }))).toContain(
      'charmander-hungry',
    )
    expect(renderGreeting(makeCreature({ happiness: 10 }))).toContain(
      'charmander-sad',
    )
    expect(renderGreeting(makeCreature({ hygiene: 10 }))).toContain(
      'charmander-dirty',
    )
    const hungryDirty = renderGreeting(
      makeCreature({ satiety: 10, hygiene: 10 }),
    )
    expect(hungryDirty).toContain('charmander-hungry-dirty')
    expect(hungryDirty).toContain('data-accent="hungry"')

    const sadDirty = renderGreeting(
      makeCreature({ satiety: 10, hygiene: 10, happiness: 10 }),
    )
    expect(sadDirty).toContain('charmander-sad-dirty')
    expect(sadDirty).toContain('data-accent="hungry"')
  })

  it('calcula el ánimo en el instante `now`, no cuando se guardó', () => {
    const creature = makeCreature({ satiety: 25 })

    expect(renderGreeting(creature, NOW + GREETING_AFTER_MS)).toContain(
      'charmander-hungry',
    )
  })

  it('muestra el huevo, y no la criatura, si todavía no se ha abierto', () => {
    const creature = makeCreature({}, { egg: createEgg(NOW) })
    const markup = renderGreeting(creature, NOW + GREETING_AFTER_MS)

    expect(markup).toContain('Huevo de Charmander listo para eclosionar')
    expect(markup).toContain('el huevo se está abriendo')
    expect(markup).not.toContain('charmander-happy')
  })
})
