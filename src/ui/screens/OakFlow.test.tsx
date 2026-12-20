import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createCreature } from '../../game/creature.ts'
import { getGreetingMessage } from '../../game/greeting.ts'
import type { SaveData } from '../../game/types.ts'
import { GREETING_AFTER_MS } from '../../game/visit.ts'
import { OakFlow } from './OakFlow.tsx'

const NOW = 1_700_000_000_000
const CREATURE = createCreature('creature-1', 'squirtle', NOW)

const NEW_GAME: SaveData = {
  version: 1,
  playerName: null,
  lastVisitAt: null,
  creature: null,
}

function render(changes: Partial<SaveData> = {}, now = NOW): string {
  return renderToStaticMarkup(
    <OakFlow save={{ ...NEW_GAME, ...changes }} now={now} onAction={() => {}}>
      <p>El juego</p>
    </OakFlow>,
  )
}

describe('OakFlow', () => {
  it('empieza con la bienvenida en una partida nueva', () => {
    const html = render()

    expect(html).toContain('Soy Oak, el Profesor Pokémon.')
    expect(html).not.toContain('El juego')
  })

  it('pasa a los huevos si ya hay nombre pero no criatura', () => {
    const html = render({ playerName: 'Antonio' })

    expect(html).toContain('Antonio')
    expect(html).toContain('Toca un huevo')
    expect(html).not.toContain('El juego')
  })

  it('saluda al volver después de varias horas', () => {
    const later = NOW + GREETING_AFTER_MS
    const html = render(
      { playerName: 'Antonio', creature: CREATURE, lastVisitAt: NOW },
      later,
    )

    expect(html).toContain(getGreetingMessage('Antonio', CREATURE, later))
    expect(html).not.toContain('El juego')
  })

  it('enseña solo el juego si ha pasado poco tiempo', () => {
    const html = render(
      { playerName: 'Antonio', creature: CREATURE, lastVisitAt: NOW },
      NOW + GREETING_AFTER_MS - 1,
    )

    expect(html).toBe('<p>El juego</p>')
  })
})
