import type { SaveData, Timestamp } from './types.ts'
import { shouldGreet } from './visit.ts'

/** Pantallas con las que se puede abrir el juego. */
export type StartScreen = 'welcome' | 'chooseEgg' | 'greeting' | 'game'

/** Decide con qué pantalla se abre el juego, según lo guardado y la hora. */
export function getStartScreen(save: SaveData, now: Timestamp): StartScreen {
  if (save.playerName === null) {
    return 'welcome'
  }

  if (save.creature === null) {
    return 'chooseEgg'
  }

  if (save.lastVisitAt !== null && shouldGreet(save.lastVisitAt, now)) {
    return 'greeting'
  }

  return 'game'
}

/**
 * Apunta la visita al abrir el juego. Si Oak va a saludar no cambia nada: el
 * saludo necesita la visita anterior y la apunta al cerrarse.
 */
export function registerVisit(save: SaveData, now: Timestamp): SaveData {
  return getStartScreen(save, now) === 'game'
    ? { ...save, lastVisitAt: now }
    : save
}
