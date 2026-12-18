import { canWarm, isHatched } from './egg.ts'
import type { EggState, Timestamp } from './types.ts'

/** Frase cuando el fuego está apagado y se puede dar calor. */
export const EGG_COLD_MESSAGE =
  'El huevo está frío. ¡Dale calor para que nazca antes!'

/** Frase mientras el fuego sigue encendido y todavía no se puede dar calor. */
export const EGG_WARM_MESSAGE =
  'El fuego todavía está caliente. Espera a que se apague para encenderlo.'

/** Frase cuando el huevo ya puede abrirse y espera a que lo toquen. */
export const EGG_HATCHING_MESSAGE = '¡Algo se mueve dentro! Tócalo.'

/** Elige la frase de la pantalla del huevo según cómo esté en el instante `now`. */
export function getEggMessage(egg: EggState, now: Timestamp): string {
  // Primero la eclosión: puede llegar con el fuego todavía caliente.
  if (isHatched(egg, now)) return EGG_HATCHING_MESSAGE
  if (canWarm(egg, now)) return EGG_COLD_MESSAGE
  return EGG_WARM_MESSAGE
}
