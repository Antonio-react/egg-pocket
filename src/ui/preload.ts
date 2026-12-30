import oak from '../assets/oak/oak.webp'
import type { Creature } from '../game/types.ts'
import {
  getBackgroundAsset,
  getLavaOverlayAsset,
  MOON_ASSETS,
} from './backgrounds/assets.ts'
import {
  CAMPFIRE_ASSETS,
  EGG_ASSETS,
  getCreatureAsset,
  getEggAsset,
  getEggshellAsset,
  preloadCareAssets,
  preloadSpeciesAssets,
  preloadUrl,
} from './creatures/assets.ts'

function preloadAll(urls: readonly (string | null)[]): void {
  for (const url of urls) {
    if (url !== null) preloadUrl(url)
  }
}

/**
 * Adelanta en segundo plano las imágenes de las pantallas que vienen después, en
 * el orden en que se van a ver, para que ninguna aparezca tarde:
 * - Sin criatura: Oak, los tres huevos para elegir y la fogata.
 * - Con huevo: su paisaje, la fogata, la eclosión y Oak, y luego la casa.
 * - Ya nacida: su paisaje, Oak, que saluda al volver, sus caras y los cuidados.
 * Cada imagen se pide una sola vez, así que se puede llamar en cada cambio.
 */
export function preloadGameAssets(
  creature: Pick<Creature, 'speciesId' | 'stage' | 'egg'> | null,
): void {
  if (creature === null) {
    preloadAll([
      oak,
      ...Object.values(EGG_ASSETS),
      ...Object.values(CAMPFIRE_ASSETS),
    ])
    return
  }

  const { speciesId, stage, egg } = creature
  const landscape = [
    getBackgroundAsset(speciesId),
    getLavaOverlayAsset(speciesId),
    ...Object.values(MOON_ASSETS),
  ]

  if (egg !== null) {
    preloadAll([
      ...landscape,
      getEggAsset(speciesId),
      ...Object.values(CAMPFIRE_ASSETS),
      getCreatureAsset(speciesId, stage, 'normal'),
      getEggshellAsset(speciesId),
      oak,
    ])
  }
  preloadAll([...landscape, oak])
  preloadSpeciesAssets(speciesId, stage)
  preloadCareAssets(speciesId, stage)
}
