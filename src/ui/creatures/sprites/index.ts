import type { Mood, SpeciesId, Stage } from '../../../game/types.ts'
import type { CompiledSprite } from '../pixelArt.ts'
import { BULBASAUR_BABY_SPRITES } from './bulbasaur.ts'
import { CHARMANDER_BABY_SPRITES } from './charmander.ts'
import { SQUIRTLE_BABY_SPRITES } from './squirtle.ts'

export { CAMPFIRE_SPRITES, type CampfireSprites } from './campfire.ts'
export { EGG_SPRITES, getEggSprite } from './eggs.ts'

type StageSpriteMap = Readonly<Record<Mood, CompiledSprite>>

/**
 * Registro de sprites pixel art por especie y fase evolutiva.
 * En la Fase 1 solo existe la fase 1 (bebé); las fases 2 y 3 se añadirán en la tarea 2.9.
 */
export const CREATURE_SPRITES: Readonly<
  Record<SpeciesId, Partial<Record<Stage, StageSpriteMap>>>
> = {
  bulbasaur: {
    1: BULBASAUR_BABY_SPRITES,
  },
  charmander: {
    1: CHARMANDER_BABY_SPRITES,
  },
  squirtle: {
    1: SQUIRTLE_BABY_SPRITES,
  },
}

/**
 * Devuelve el sprite compilado para una especie, fase y ánimo.
 * Si la fase solicitada aún no tiene sprite propio (fases 2 y 3 en Fase 1),
 * usa el sprite bebé de la especie como respaldo seguro.
 */
export function getCreatureSprite(
  species: SpeciesId,
  stage: Stage,
  mood: Mood,
): CompiledSprite {
  const byStage = CREATURE_SPRITES[species]
  const stageSprites = byStage[stage] ?? byStage[1]!
  return stageSprites[mood]
}
