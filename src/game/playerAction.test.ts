import { describe, expect, it } from 'vitest'
import { createCreature, hatchCreature } from './creature.ts'
import { warmEgg } from './egg.ts'
import { applyCareAction } from './needs.ts'
import { applyPlayerAction } from './playerAction.ts'
import type { SaveData } from './types.ts'

const NOW = 1_700_000_000_000
const MINUTE_MS = 60 * 1000
const HOUR_MS = 60 * MINUTE_MS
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

  it('guarda el nombre limpio, sin espacios de más', () => {
    const result = applyPlayerAction(
      EMPTY_SAVE,
      { type: 'setName', name: '  Ana   María ' },
      NOW,
    )

    expect(result.playerName).toBe('Ana María')
  })

  it('no guarda un nombre que no es válido ni el mismo nombre otra vez', () => {
    const save = { ...EMPTY_SAVE, playerName: 'Antonio' }

    expect(applyPlayerAction(save, { type: 'setName', name: 'Al' }, NOW)).toBe(
      save,
    )
    expect(
      applyPlayerAction(save, { type: 'setName', name: 'R2D2' }, NOW),
    ).toBe(save)
    expect(
      applyPlayerAction(save, { type: 'setName', name: ' Antonio ' }, NOW),
    ).toBe(save)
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
    // Antes de que nazca: el huevo eclosiona a la hora de crearse.
    const at = NOW + 10 * MINUTE_MS

    const result = applyPlayerAction(EGG_SAVE, { type: 'warm' }, at)

    expect(result).not.toBe(EGG_SAVE)
    expect(result.creature?.egg?.lastWarmedAt).toBe(at)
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
    // Con el fuego todavía encendido no se puede volver a dar calor.
    const warmed = applyPlayerAction(EGG_SAVE, { type: 'warm' }, NOW)
    expect(applyPlayerAction(warmed, { type: 'warm' }, NOW + MINUTE_MS)).toBe(
      warmed,
    )
    // Recién mimada, hay que esperar para volver a mimarla.
    const petted = applyPlayerAction(
      HATCHED_SAVE,
      { type: 'care', action: 'pet' },
      HATCHED_AT + HOUR_MS,
    )
    expect(petted).not.toBe(HATCHED_SAVE)
    expect(
      applyPlayerAction(
        petted,
        { type: 'care', action: 'pet' },
        HATCHED_AT + HOUR_MS + 1,
      ),
    ).toBe(petted)
  })

  it('el saludo no hace nada sin criatura ni si la visita ya está apuntada', () => {
    expect(applyPlayerAction(EMPTY_SAVE, { type: 'greet' }, NOW)).toBe(
      EMPTY_SAVE,
    )
    expect(applyPlayerAction(EGG_SAVE, { type: 'greet' }, NOW)).toBe(EGG_SAVE)
  })
})
