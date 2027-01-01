import { getSpeciesStage } from './data/species.ts'
import type { Creature, Stage } from './types.ts'

/** Fase que viene después de cada una, o `null` si ya es la última. */
const NEXT_STAGE: Readonly<Record<Stage, Stage | null>> = {
  1: 2,
  2: 3,
  3: 4,
  4: null,
}

/** `true` si ya ha nacido y tiene el nivel que pide la fase siguiente. */
export function canEvolve(creature: Creature): boolean {
  const nextStage = NEXT_STAGE[creature.stage]
  if (creature.egg !== null || nextStage === null) {
    return false
  }

  return (
    creature.level >= getSpeciesStage(creature.speciesId, nextStage).minLevel
  )
}

/**
 * Pasa a la fase siguiente, solo una, para que se vea cada evolución. El nombre
 * cambia con ella, salvo que tenga un apodo propio. Si no le toca, no cambia nada.
 */
export function evolveCreature(creature: Creature): Creature {
  const nextStage = NEXT_STAGE[creature.stage]
  if (nextStage === null || !canEvolve(creature)) {
    return creature
  }

  const { speciesId, stage, nickname } = creature
  const hasDefaultName = nickname === getSpeciesStage(speciesId, stage).name

  return {
    ...creature,
    stage: nextStage,
    nickname: hasDefaultName
      ? getSpeciesStage(speciesId, nextStage).name
      : nickname,
  }
}
