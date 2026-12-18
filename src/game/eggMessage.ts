import { canWarm, isHatched } from './egg.ts'
import type { EggState, Timestamp } from './types.ts'

/** Frase cuando el fuego está apagado y se puede dar calor. */
export const EGG_COLD_MESSAGE =
  'El huevo está frío. ¡Dale calor para que nazca antes!'

/** Frase mientras el fuego sigue encendido y todavía no se puede dar calor. */
export const EGG_WARM_MESSAGE =
  'El fuego todavía está caliente. Espera a que se apague para encenderlo.'

/** Aviso de que el huevo ya puede abrirse. */
export const EGG_HATCHING_NOTICE = '¡Algo se mueve dentro!'

/** Lo que tiene que hacer el jugador para abrirlo. */
export const EGG_HATCHING_ACTION = 'Tócalo.'

/** Frase completa cuando el huevo ya puede abrirse y espera a que lo toquen. */
export const EGG_HATCHING_MESSAGE = `${EGG_HATCHING_NOTICE} ${EGG_HATCHING_ACTION}`

/** Frase mientras dura la eclosión, desde que se toca el huevo. */
export const EGG_HATCHING_PROGRESS_MESSAGE = '¡El huevo está eclosionando!'

/** Frase final de la eclosión, cuando la criatura toca el suelo. */
export function getBornMessage(name: string): string {
  return `¡${name} ha salido del cascarón!`
}

/** Elige la frase de la pantalla del huevo según cómo esté en el instante `now`. */
export function getEggMessage(egg: EggState, now: Timestamp): string {
  // Primero la eclosión: puede llegar con el fuego todavía caliente.
  if (isHatched(egg, now)) return EGG_HATCHING_MESSAGE
  if (canWarm(egg, now)) return EGG_COLD_MESSAGE
  return EGG_WARM_MESSAGE
}
