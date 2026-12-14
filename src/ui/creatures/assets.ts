import bulbasaurDirty from '../../assets/creatures/bulbasaur-dirty.webp'
import bulbasaurHappy from '../../assets/creatures/bulbasaur-happy.webp'
import bulbasaurNormal from '../../assets/creatures/bulbasaur-normal.webp'
import bulbasaurSad from '../../assets/creatures/bulbasaur-sad.webp'
import bulbasaurSleeping from '../../assets/creatures/bulbasaur-sleeping.webp'
import campfireLit from '../../assets/creatures/campfire-lit.webp'
import campfireUnlit from '../../assets/creatures/campfire-unlit.webp'
import charmanderNormal from '../../assets/creatures/charmander-normal.webp'
import charmanderSad from '../../assets/creatures/charmander-sad.webp'
import eggBulbasaur from '../../assets/creatures/egg-bulbasaur.webp'
import eggCharmander from '../../assets/creatures/egg-charmander.webp'
import eggSquirtle from '../../assets/creatures/egg-squirtle.webp'
import squirtleNormal from '../../assets/creatures/squirtle-normal.webp'
import type { Mood, SpeciesId, Stage } from '../../game/types.ts'
import { resolveAvailableStage } from './metadata.ts'

type MoodAssetMap = Readonly<Record<Mood, string>>

/**
 * Sprites WebP estilo anime con fondo transparente por especie y fase evolutiva.
 * Los estados aún pendientes por límite de cuota de generación usan `normal`
 * como respaldo temporal hasta completarlos.
 */
export const CREATURE_ASSETS: Readonly<
  Record<SpeciesId, Partial<Record<Stage, MoodAssetMap>>>
> = {
  bulbasaur: {
    1: {
      happy: bulbasaurHappy,
      normal: bulbasaurNormal,
      sad: bulbasaurSad,
      dirty: bulbasaurDirty,
      sleeping: bulbasaurSleeping,
    },
  },
  charmander: {
    1: {
      // TODO(#11): reemplazar respaldo temporal cuando se genere la variante happy
      happy: charmanderNormal,
      normal: charmanderNormal,
      sad: charmanderSad,
      // TODO(#11): reemplazar respaldo temporal cuando se genere la variante dirty
      dirty: charmanderNormal,
      // TODO(#11): reemplazar respaldo temporal cuando se genere la variante sleeping
      sleeping: charmanderNormal,
    },
  },
  squirtle: {
    1: {
      // TODO(#11): reemplazar respaldos temporales cuando se generen las variantes de Squirtle
      happy: squirtleNormal,
      normal: squirtleNormal,
      sad: squirtleNormal,
      dirty: squirtleNormal,
      sleeping: squirtleNormal,
    },
  },
}

/** Devuelve la URL del sprite WebP para una especie, fase y ánimo. */
export function getCreatureAsset(
  species: SpeciesId,
  stage: Stage,
  mood: Mood,
): string {
  const availableStage = resolveAvailableStage(stage)
  const byStage = CREATURE_ASSETS[species]
  const stageAssets = byStage[availableStage] ?? byStage[1]!
  return stageAssets[mood]
}

/** Devuelve las URLs únicas de los 5 ánimos de una especie/fase para precargarlas. */
export function getSpeciesMoodAssets(
  species: SpeciesId,
  stage: Stage,
): readonly string[] {
  const availableStage = resolveAvailableStage(stage)
  const byStage = CREATURE_ASSETS[species]
  const stageAssets = byStage[availableStage] ?? byStage[1]!
  return Array.from(new Set(Object.values(stageAssets)))
}

/** Sprites WebP de los 3 huevos diferenciados por especie. */
export const EGG_ASSETS: Readonly<Record<SpeciesId, string>> = {
  bulbasaur: eggBulbasaur,
  charmander: eggCharmander,
  squirtle: eggSquirtle,
}

/** Devuelve la URL del sprite WebP del huevo de una especie. */
export function getEggAsset(species: SpeciesId): string {
  return EGG_ASSETS[species]
}

/** Sprites WebP de la fogata encendida y apagada. */
export const CAMPFIRE_ASSETS = {
  lit: campfireLit,
  unlit: campfireUnlit,
} as const
