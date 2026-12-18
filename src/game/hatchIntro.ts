import { getSpecies } from './data/species.ts'
import type { SpeciesId } from './types.ts'

/** Lo que dice Oak, frase a frase, cuando vuelve tras la eclosión. */
export function getHatchIntroMessages(
  playerName: string,
  species: SpeciesId,
): string[] {
  const speciesName = getSpecies(species).name

  return [
    `¡Enhorabuena, ${playerName}! ¡Tu ${speciesName} ya ha salido del cascarón!`,
    'A partir de hoy cuidarás de él. Sus barras te dirán lo que necesita.',
    'Si tiene hambre, dale de comer. Si está sucio, límpialo. Y dale mucho cariño.',
    '¡Espero que lo paséis muy bien juntos en vuestra nueva aventura!',
    `Pasaré de vez en cuando a ver cómo estáis. ¡Hasta pronto, ${playerName}!`,
  ]
}
