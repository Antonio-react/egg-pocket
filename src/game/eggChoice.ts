import type { SpeciesId } from './types.ts'

/** Lo que dice Oak de cada huevo. */
const EGG_TEXT: Readonly<Record<SpeciesId, string>> = {
  bulbasaur:
    '¡El huevo de Bulbasaur, de tipo planta! Es tranquilo y aguanta mucho. ¿Te lo quedas?',
  charmander:
    '¡El huevo de Charmander, de tipo fuego! Es rápido y pega fuerte. ¿Te lo quedas?',
  squirtle:
    '¡El huevo de Squirtle, de tipo agua! Su caparazón lo protege muy bien. ¿Te lo quedas?',
}

/** Devuelve lo que dice Oak según el huevo elegido, o la invitación a elegir si no hay ninguno. */
export function getEggChoiceMessage(
  playerName: string,
  selected: SpeciesId | null,
): string {
  if (selected === null) {
    return `¡Encantado, ${playerName}! Aquí tienes tres huevos. Elige el que quieras cuidar.`
  }

  return EGG_TEXT[selected]
}
