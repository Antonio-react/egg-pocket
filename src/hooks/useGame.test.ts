import { describe, expect, it } from 'vitest'
import { createCreature } from '../game/creature.ts'
import type { SaveData } from '../game/types.ts'
import { runPlayerAction } from './useGame.ts'

const NOW = 1_700_000_000_000
const HOUR_MS = 60 * 60 * 1000

const EGG_SAVE: SaveData = {
  version: 1,
  playerName: 'Antonio',
  lastVisitAt: NOW,
  creature: createCreature('creature-1', 'charmander', NOW),
}

describe('runPlayerAction', () => {
  it('encadena dos acciones seguidas sin que la segunda pise a la primera', () => {
    const latest = { current: EGG_SAVE }
    const saved: SaveData[] = []

    runPlayerAction(latest, { type: 'warm' }, NOW + 1, (s) => saved.push(s))
    runPlayerAction(latest, { type: 'greet' }, NOW + 2, (s) => saved.push(s))

    // La segunda parte de la partida que dejó la primera: el calor sigue ahí.
    expect(saved).toHaveLength(2)
    expect(saved[1].creature?.egg?.lastWarmedAt).toBe(NOW + 1)
    expect(saved[1].lastVisitAt).toBe(NOW + 2)
    expect(latest.current).toBe(saved[1])
  })

  it('no guarda nada si la acción no cambia la partida', () => {
    const latest = { current: EGG_SAVE }
    const saved: SaveData[] = []

    const changed = runPlayerAction(
      latest,
      { type: 'hatch' },
      NOW + HOUR_MS / 2,
      (s) => saved.push(s),
    )

    expect(changed).toBe(false)
    expect(saved).toEqual([])
    expect(latest.current).toBe(EGG_SAVE)
  })

  it('dice si la acción ha cambiado la partida', () => {
    const latest = { current: EGG_SAVE }

    expect(
      runPlayerAction(latest, { type: 'hatch' }, NOW + HOUR_MS, () => {}),
    ).toBe(true)
    expect(latest.current.creature?.egg).toBeNull()
  })

  it('no hace nada mientras la partida no se ha cargado', () => {
    const latest = { current: null }
    const saved: SaveData[] = []

    expect(
      runPlayerAction(latest, { type: 'warm' }, NOW, (s) => saved.push(s)),
    ).toBe(false)
    expect(saved).toEqual([])
  })
})
