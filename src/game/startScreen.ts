import type { SaveData, Timestamp } from './types.ts'
import { shouldGreet } from './visit.ts'

/** Pantallas con las que se puede abrir el juego. */
export type StartScreen = 'welcome' | 'chooseEgg' | 'greeting' | 'game'

/** Las de abrir el juego y la de Oak al dar el huevo recién elegido. */
export type OakScreen = StartScreen | 'eggIntro'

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
 * Si lo que pregunta o cuenta Oak ya no vale, porque en otra pestaña se ha puesto el
 * nombre, se ha elegido huevo o ha nacido. `chosenId` es la criatura elegida en esta.
 */
export function isOakScreenOutdated(
  screen: OakScreen,
  save: SaveData,
  chosenId: string | null,
): boolean {
  const { playerName, creature } = save
  if (screen === 'welcome') return playerName !== null
  if (screen === 'chooseEgg') return creature !== null
  if (screen === 'eggIntro') {
    return (
      creature === null || creature.egg === null || creature.id !== chosenId
    )
  }
  return false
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
