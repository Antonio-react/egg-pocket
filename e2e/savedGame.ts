import type { Page } from '@playwright/test'
import { computeAppVersion } from '../build/appVersion.ts'
import { SKIP_INTRO_PARAM } from '../src/dev/skipIntro.ts'
import type { Creature, SaveData } from '../src/game/types.ts'

/** El juego sin la intro delante, para probar lo que viene después. */
export const GAME_URL = `/?${SKIP_INTRO_PARAM}`

/** El juego como lo abre el jugador: con la intro. */
export const INTRO_URL = '/'

/** La versión que lleva dentro el juego compilado. */
export const CURRENT_VERSION = computeAppVersion(process.cwd())

export const NEW_GAME: SaveData = {
  version: 1,
  playerName: null,
  lastVisitAt: null,
  creature: null,
}

export function playing(creature: Creature, lastVisitAt: number): SaveData {
  return { ...NEW_GAME, playerName: 'Ana', creature, lastVisitAt }
}

/** Abre el juego en un móvil donde ya estaban guardadas esa partida y esa versión. */
export async function openGame(
  page: Page,
  save: SaveData,
  seenVersion = CURRENT_VERSION,
  url = GAME_URL,
) {
  await page.addInitScript(
    ([save, version]) => {
      // Solo la primera vez: al recargar, manda lo que haya guardado el juego.
      if (localStorage.getItem('egg-pocket:save') !== null) return
      localStorage.setItem('egg-pocket:save', save)
      localStorage.setItem('egg-pocket:version', version)
    },
    [JSON.stringify(save), seenVersion],
  )
  await page.goto(url)
}

export function button(page: Page, name: string | RegExp) {
  return page.getByRole('button', { name })
}
