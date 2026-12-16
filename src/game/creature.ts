import { getSpecies } from './data/species.ts'
import { createEgg, isHatched } from './egg.ts'
import { createInitialNeeds } from './needs.ts'
import type { Creature, SpeciesId, Timestamp } from './types.ts'

/** Puntos de energía con los que empieza la criatura. */
const INITIAL_ENERGY = 5

/** Crea la criatura recién elegida, todavía dentro de su huevo. */
export function createCreature(
  id: string,
  speciesId: SpeciesId,
  now: Timestamp,
): Creature {
  return {
    id,
    speciesId,
    nickname: getSpecies(speciesId).name,
    stage: 1,
    level: 1,
    xp: 0,
    egg: createEgg(now),
    needs: createInitialNeeds(now),
    energy: { current: INITIAL_ENERGY, updatedAt: now },
    trainingPoints: { hp: 0, attack: 0, defense: 0, speed: 0 },
    moveIds: [],
  }
}

/**
 * Saca a la criatura del huevo. Sus necesidades empiezan a contar en `now`, no
 * cuando se eligió el huevo. Si no está listo o ya había nacido, no cambia nada.
 */
export function hatchCreature(creature: Creature, now: Timestamp): Creature {
  if (creature.egg === null || !isHatched(creature.egg, now)) {
    return creature
  }

  return { ...creature, egg: null, needs: createInitialNeeds(now) }
}
