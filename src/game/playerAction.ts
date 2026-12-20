import { createCreature, hatchCreature } from './creature.ts'
import { warmEgg } from './egg.ts'
import { applyCareAction } from './needs.ts'
import { isValidPlayerName, normalizePlayerName } from './playerName.ts'
import type {
  CareAction,
  Creature,
  SaveData,
  SpeciesId,
  Timestamp,
} from './types.ts'

/** Todo lo que el jugador puede hacer y cambia la partida guardada. */
export type PlayerAction =
  | { type: 'setName'; name: string }
  /** El identificador lo crea quien llama: aquí no se usa el azar del navegador. */
  | { type: 'chooseEgg'; species: SpeciesId; creatureId: string }
  | { type: 'greet' }
  | { type: 'warm' }
  | { type: 'hatch' }
  | { type: 'care'; action: CareAction }

/**
 * Aplica una acción del jugador a la partida en el instante `now`.
 * Si la acción no se puede hacer, devuelve la misma partida (no una copia),
 * para que quien llama sepa que no hay nada que guardar.
 */
export function applyPlayerAction(
  save: SaveData,
  action: PlayerAction,
  now: Timestamp,
): SaveData {
  switch (action.type) {
    case 'setName': {
      const name = normalizePlayerName(action.name)
      if (!isValidPlayerName(name) || name === save.playerName) return save
      return { ...save, playerName: name }
    }
    case 'chooseEgg':
      if (save.creature !== null) return save
      return {
        ...save,
        lastVisitAt: now,
        creature: createCreature(action.creatureId, action.species, now),
      }
    case 'greet':
      if (save.creature === null || save.lastVisitAt === now) return save
      return { ...save, lastVisitAt: now }
    case 'warm':
      return updateCreature(save, (creature) => {
        if (creature.egg === null) return creature
        const egg = warmEgg(creature.egg, now)
        return egg === creature.egg ? creature : { ...creature, egg }
      })
    case 'hatch':
      return updateCreature(save, (creature) => hatchCreature(creature, now))
    case 'care':
      return updateCreature(save, (creature) => {
        if (creature.egg !== null) return creature
        const needs = applyCareAction(creature.needs, action.action, now)
        return needs === creature.needs ? creature : { ...creature, needs }
      })
  }
}

/** Cambia la criatura; si no hay o no cambia, devuelve la misma partida. */
function updateCreature(
  save: SaveData,
  change: (creature: Creature) => Creature,
): SaveData {
  if (save.creature === null) return save
  const creature = change(save.creature)
  return creature === save.creature ? save : { ...save, creature }
}
