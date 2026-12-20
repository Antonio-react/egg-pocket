import { describe, expect, it } from 'vitest'
import { createCreature, hatchCreature } from './creature.ts'
import { warmEgg } from './egg.ts'
import { applyCareAction } from './needs.ts'
import { applyPlayerAction } from './playerAction.ts'
import type { SaveData } from './types.ts'

const NOW = 1_700_000_000_000
const HOUR_MS = 60 * 60 * 1000
const DAY_MS = 24 * HOUR_MS

const EMPTY_SAVE: SaveData = {
  version: 1,
  playerName: null,
  lastVisitAt: null,
  creature: null,
}

const EGG_SAVE: SaveData = {
  version: 1,
  playerName: 'Antonio',
  lastVisitAt: NOW,
  creature: createCreature('creature-1', 'charmander', NOW),
}

/** La criatura de `EGG_SAVE`, ya nacida: el huevo tarda como mucho un día. */
const HATCHED_AT = NOW + DAY_MS
const HATCHED_SAVE: SaveData = {
  ...EGG_SAVE,
  creature: hatchCreature(EGG_SAVE.creature!, HATCHED_AT),
}

describe('applyPlayerAction', () => {
  it('guarda el nombre del jugador', () => {
    const result = applyPlayerAction(
      EMPTY_SAVE,
      { type: 'setName', name: 'Antonio' },
      NOW,
    )

    expect(result).toEqual({ ...EMPTY_SAVE, playerName: 'Antonio' })
  })

  it('al elegir huevo crea la criatura y apunta la visita', () => {
    const save = { ...EMPTY_SAVE, playerName: 'Antonio' }

    const result = applyPlayerAction(
      save,
      { type: 'chooseEgg', species: 'squirtle', creatureId: 'abc' },
      NOW,
    )

    expect(result).toEqual({
      ...save,
      lastVisitAt: NOW,
      creature: createCreature('abc', 'squirtle', NOW),
    })
  })

  it('no cambia la criatura si ya había elegido huevo', () => {
    const result = applyPlayerAction(
      EGG_SAVE,
      { type: 'chooseEgg', species: 'squirtle', creatureId: 'abc' },
      NOW + HOUR_MS,
    )

    expect(result).toBe(EGG_SAVE)
  })

  it('al cerrar el saludo de Oak apunta la visita', () => {
    const result = applyPlayerAction(EGG_SAVE, { type: 'greet' }, NOW + DAY_MS)

    expect(result).toEqual({ ...EGG_SAVE, lastVisitAt: NOW + DAY_MS })
  })

  it('da calor al huevo con la lógica del huevo', () => {
    const at = NOW + HOUR_MS

    const result = applyPlayerAction(EGG_SAVE, { type: 'warm' }, at)

    expect(result.creature?.egg).toEqual(warmEgg(EGG_SAVE.creature!.egg!, at))
  })

  it('eclosiona cuando el huevo está listo', () => {
    const result = applyPlayerAction(EGG_SAVE, { type: 'hatch' }, HATCHED_AT)

    expect(result).toEqual(HATCHED_SAVE)
  })

  it('aplica comer, limpiar y mimar a la criatura nacida', () => {
    const at = HATCHED_AT + HOUR_MS

    for (const action of ['feed', 'clean', 'pet'] as const) {
      const result = applyPlayerAction(
        HATCHED_SAVE,
        { type: 'care', action },
        at,
      )

      expect(result.creature?.needs).toEqual(
        applyCareAction(HATCHED_SAVE.creature!.needs, action, at),
      )
    }
  })

  it('devuelve la misma partida, sin copiarla, si la acción no se puede hacer', () => {
    // Así quien la llama sabe que no hay nada que guardar.
    expect(applyPlayerAction(EMPTY_SAVE, { type: 'warm' }, NOW)).toBe(
      EMPTY_SAVE,
    )
    expect(applyPlayerAction(EMPTY_SAVE, { type: 'hatch' }, NOW)).toBe(
      EMPTY_SAVE,
    )
    expect(
      applyPlayerAction(EMPTY_SAVE, { type: 'care', action: 'feed' }, NOW),
    ).toBe(EMPTY_SAVE)
    // El huevo todavía no está listo.
    expect(applyPlayerAction(EGG_SAVE, { type: 'hatch' }, NOW)).toBe(EGG_SAVE)
    // Dentro del huevo no se le puede dar de comer.
    expect(
      applyPlayerAction(EGG_SAVE, { type: 'care', action: 'feed' }, NOW),
    ).toBe(EGG_SAVE)
    // Ya ha nacido: no hay huevo al que dar calor.
    expect(applyPlayerAction(HATCHED_SAVE, { type: 'warm' }, HATCHED_AT)).toBe(
      HATCHED_SAVE,
    )
  })
})
