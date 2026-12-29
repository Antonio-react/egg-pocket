/**
 * La partida de la página de pruebas (`?pruebas`). Va aparte de la del juego: en
 * Android y en el ordenador, la app instalada y el navegador comparten los datos.
 */
import type { TimeOfDay } from '../game/types.ts'
import { VERSION_KEY } from '../storage/appVersion.ts'
import { SAVE_KEY } from '../storage/localRepository.ts'
import { SKIP_INTRO_PARAM } from './skipIntro.ts'
import { TEST_MOMENT_PARAM } from './testClock.ts'

export const TEST_SAVE_KEY = 'egg-pocket:test-save'
export const TEST_VERSION_KEY = 'egg-pocket:test-version'

/** Parámetro con el que la página de pruebas abre el juego con su partida. */
const TEST_GAME_PARAM = 'partida-de-pruebas'

function isTestQuery(query: URLSearchParams): boolean {
  return ['pruebas', TEST_GAME_PARAM, TEST_MOMENT_PARAM].some((param) =>
    query.has(param),
  )
}

/** Nombre con el que se guarda la partida que toca según la dirección. */
export function getSaveKey(query: URLSearchParams): string {
  return isTestQuery(query) ? TEST_SAVE_KEY : SAVE_KEY
}

/** Nombre con el que se guarda la versión vista según la dirección. */
export function getVersionKey(query: URLSearchParams): string {
  return isTestQuery(query) ? TEST_VERSION_KEY : VERSION_KEY
}

/** Dirección del juego dentro de la página de pruebas; con `null`, a la hora real. */
export function getTestGameUrl(
  moment: TimeOfDay | null,
  skipIntro = false,
): string {
  const url = `/?${TEST_GAME_PARAM}${skipIntro ? `&${SKIP_INTRO_PARAM}` : ''}`
  return moment === null ? url : `${url}&${TEST_MOMENT_PARAM}=${moment}`
}
