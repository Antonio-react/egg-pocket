import bulbasaurDay from '../../assets/backgrounds/bulbasaur-day.webp'
import charmanderDay from '../../assets/backgrounds/charmander-day.webp'
import charmanderLava from '../../assets/backgrounds/charmander-lava.webp'
import moon from '../../assets/backgrounds/moon.webp'
import moonShadow from '../../assets/backgrounds/moon-shadow.webp'
import squirtleDay from '../../assets/backgrounds/squirtle-day.webp'
import type { SpeciesId } from '../../game/types.ts'

/** Fondos diurnos en WebP por especie (la tarde y la noche se tiñen por CSS). */
export const BACKGROUND_ASSETS: Readonly<Record<SpeciesId, string>> = {
  bulbasaur: bulbasaurDay,
  charmander: charmanderDay,
  squirtle: squirtleDay,
}

/** Color de la primera fila de cada paisaje: prolonga el cielo en las pantallas altas. */
export const SKY_COLORS: Readonly<Record<SpeciesId, string>> = {
  bulbasaur: '#7bc8f1',
  charmander: '#379ce7',
  squirtle: '#70baeb',
}

/** Color de la última fila de cada paisaje: prolonga el suelo por debajo del dibujo. */
export const GROUND_COLORS: Readonly<Record<SpeciesId, string>> = {
  bulbasaur: '#c7da68',
  charmander: '#5f4f6c',
  squirtle: '#84ba4a',
}

/** La misma luna dos veces: con toda la cara iluminada y en sombra (luz cenicienta). */
export const MOON_ASSETS = { lit: moon, shadow: moonShadow } as const

/** Devuelve la URL del paisaje diurno de la especie indicada. */
export function getBackgroundAsset(species: SpeciesId): string {
  return BACKGROUND_ASSETS[species]
}

/** Devuelve la capa transparente de lava para Charmander (o `null` en el resto de especies). */
export function getLavaOverlayAsset(species: SpeciesId): string | null {
  return species === 'charmander' ? charmanderLava : null
}
