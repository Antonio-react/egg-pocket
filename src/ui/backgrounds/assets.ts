import bulbasaurDay from '../../assets/backgrounds/bulbasaur-day.webp'
import charmanderDay from '../../assets/backgrounds/charmander-day.webp'
import charmanderLava from '../../assets/backgrounds/charmander-lava.webp'
import squirtleDay from '../../assets/backgrounds/squirtle-day.webp'
import type { SpeciesId } from '../../game/types.ts'

/** Fondos diurnos en WebP por especie (la tarde y la noche se tiñen por CSS). */
export const BACKGROUND_ASSETS: Readonly<Record<SpeciesId, string>> = {
  bulbasaur: bulbasaurDay,
  charmander: charmanderDay,
  squirtle: squirtleDay,
}

/** Devuelve la URL del paisaje diurno de la especie indicada. */
export function getBackgroundAsset(species: SpeciesId): string {
  return BACKGROUND_ASSETS[species]
}

/** Devuelve la capa transparente de lava para Charmander (o `null` en el resto de especies). */
export function getLavaOverlayAsset(species: SpeciesId): string | null {
  return species === 'charmander' ? charmanderLava : null
}
