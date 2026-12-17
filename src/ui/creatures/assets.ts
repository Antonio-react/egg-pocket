import bulbasaurDirty from '../../assets/creatures/bulbasaur-dirty.webp'
import bulbasaurHappy from '../../assets/creatures/bulbasaur-happy.webp'
import bulbasaurNormal from '../../assets/creatures/bulbasaur-normal.webp'
import bulbasaurPeekingDirty from '../../assets/creatures/bulbasaur-peeking-dirty.webp'
import bulbasaurPeeking from '../../assets/creatures/bulbasaur-peeking.webp'
import bulbasaurSadDirty from '../../assets/creatures/bulbasaur-sad-dirty.webp'
import bulbasaurSad from '../../assets/creatures/bulbasaur-sad.webp'
import bulbasaurSleepingDirty from '../../assets/creatures/bulbasaur-sleeping-dirty.webp'
import bulbasaurSleeping from '../../assets/creatures/bulbasaur-sleeping.webp'
import campfireFlame from '../../assets/creatures/campfire-flame.webp'
import campfireLitBase from '../../assets/creatures/campfire-lit-base.webp'
import campfireUnlit from '../../assets/creatures/campfire-unlit.webp'
import charmanderDirty from '../../assets/creatures/charmander-dirty.webp'
import charmanderHappy from '../../assets/creatures/charmander-happy.webp'
import charmanderNormal from '../../assets/creatures/charmander-normal.webp'
import charmanderPeekingDirty from '../../assets/creatures/charmander-peeking-dirty.webp'
import charmanderPeeking from '../../assets/creatures/charmander-peeking.webp'
import charmanderSadDirty from '../../assets/creatures/charmander-sad-dirty.webp'
import charmanderSad from '../../assets/creatures/charmander-sad.webp'
import charmanderSleepingDirty from '../../assets/creatures/charmander-sleeping-dirty.webp'
import charmanderSleeping from '../../assets/creatures/charmander-sleeping.webp'
import eggBulbasaur from '../../assets/creatures/egg-bulbasaur.webp'
import eggCharmander from '../../assets/creatures/egg-charmander.webp'
import eggSquirtle from '../../assets/creatures/egg-squirtle.webp'
import squirtleDirty from '../../assets/creatures/squirtle-dirty.webp'
import squirtleHappy from '../../assets/creatures/squirtle-happy.webp'
import squirtleNormal from '../../assets/creatures/squirtle-normal.webp'
import squirtlePeekingDirty from '../../assets/creatures/squirtle-peeking-dirty.webp'
import squirtlePeeking from '../../assets/creatures/squirtle-peeking.webp'
import squirtleSadDirty from '../../assets/creatures/squirtle-sad-dirty.webp'
import squirtleSad from '../../assets/creatures/squirtle-sad.webp'
import squirtleSleepingDirty from '../../assets/creatures/squirtle-sleeping-dirty.webp'
import squirtleSleeping from '../../assets/creatures/squirtle-sleeping.webp'
import type { CreaturePose, SpeciesId, Stage } from '../../game/types.ts'
import { resolveAvailableStage } from './metadata.ts'

type PoseAssetMap = Readonly<Record<CreaturePose, string>>

type SpeciesStageAssets = Readonly<
  { 1: PoseAssetMap } & Partial<Record<2 | 3, PoseAssetMap>>
>

const preloadedUrls = new Set<string>()

/**
 * Sprites WebP estilo anime con fondo transparente por especie, fase evolutiva y pose.
 * En la Fase 1 está poblada la fase 1 (bebé, 9 poses por especie); las fases 2 y 3 se añadirán en la tarea 2.9.
 */
export const CREATURE_ASSETS: Readonly<Record<SpeciesId, SpeciesStageAssets>> =
  {
    bulbasaur: {
      1: {
        happy: bulbasaurHappy,
        normal: bulbasaurNormal,
        sad: bulbasaurSad,
        dirty: bulbasaurDirty,
        'sad-dirty': bulbasaurSadDirty,
        sleeping: bulbasaurSleeping,
        'sleeping-dirty': bulbasaurSleepingDirty,
        peeking: bulbasaurPeeking,
        'peeking-dirty': bulbasaurPeekingDirty,
      },
    },
    charmander: {
      1: {
        happy: charmanderHappy,
        normal: charmanderNormal,
        sad: charmanderSad,
        dirty: charmanderDirty,
        'sad-dirty': charmanderSadDirty,
        sleeping: charmanderSleeping,
        'sleeping-dirty': charmanderSleepingDirty,
        peeking: charmanderPeeking,
        'peeking-dirty': charmanderPeekingDirty,
      },
    },
    squirtle: {
      1: {
        happy: squirtleHappy,
        normal: squirtleNormal,
        sad: squirtleSad,
        dirty: squirtleDirty,
        'sad-dirty': squirtleSadDirty,
        sleeping: squirtleSleeping,
        'sleeping-dirty': squirtleSleepingDirty,
        peeking: squirtlePeeking,
        'peeking-dirty': squirtlePeekingDirty,
      },
    },
  }

/** Devuelve la URL del sprite WebP para una especie, fase y pose. */
export function getCreatureAsset(
  species: SpeciesId,
  stage: Stage,
  pose: CreaturePose,
): string {
  const availableStage = resolveAvailableStage(stage)
  const byStage = CREATURE_ASSETS[species]
  const stageAssets = byStage[availableStage] ?? byStage[1]
  return stageAssets[pose]
}

/** Devuelve las URLs únicas de las 9 poses de una especie/fase para precargarlas. */
export function getSpeciesMoodAssets(
  species: SpeciesId,
  stage: Stage,
): readonly string[] {
  const availableStage = resolveAvailableStage(stage)
  const byStage = CREATURE_ASSETS[species]
  const stageAssets = byStage[availableStage] ?? byStage[1]
  return Array.from(new Set(Object.values(stageAssets)))
}

/**
 * Precarga una sola vez por URL las 9 poses de una especie para evitar
 * parpadeos al cambiar de ánimo y sin repetir `new Image()` entre instancias.
 */
export function preloadSpeciesAssets(
  species: SpeciesId,
  stage: Stage = 1,
): void {
  if (typeof Image === 'undefined') {
    return
  }
  for (const url of getSpeciesMoodAssets(species, stage)) {
    if (preloadedUrls.has(url)) {
      continue
    }
    preloadedUrls.add(url)
    const preloader = new Image()
    preloader.src = url
  }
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

/** Sprites WebP de la fogata (base estática, llama animada y estado apagado). */
export const CAMPFIRE_ASSETS = {
  litBase: campfireLitBase,
  flame: campfireFlame,
  unlit: campfireUnlit,
} as const
