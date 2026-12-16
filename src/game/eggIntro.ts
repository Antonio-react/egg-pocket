import { getSpecies } from './data/species.ts'
import type { SpeciesId } from './types.ts'

/** Lo que dice Oak, frase a frase, al entregar el huevo. */
export function getEggIntroMessages(
  playerName: string,
  species: SpeciesId,
): string[] {
  const speciesName = getSpecies(species).name

  return [
    `¡Buena elección, ${playerName}! Este huevo de ${speciesName} ya es tuyo.`,
    'Nacerá en una hora. Si le das calor, nacerá 5 minutos antes.',
    'El fuego tarda 10 minutos en apagarse. Después, podrás darle calor otra vez.',
    'Cuídalo bien. ¡Tu aventura está a punto de comenzar!',
    `Vendré a ver cómo os va. ¡Hasta pronto, ${playerName}!`,
  ]
}
