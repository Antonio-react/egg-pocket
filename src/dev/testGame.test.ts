import { describe, expect, it } from 'vitest'
import { VERSION_KEY } from '../storage/appVersion.ts'
import { SAVE_KEY } from '../storage/localRepository.ts'
import { SKIP_INTRO_PARAM } from './skipIntro.ts'
import {
  parseTestMoment,
  TEST_MOMENT_PARAM,
  TEST_MOMENTS,
} from './testClock.ts'
import {
  getSaveKey,
  getTestGameUrl,
  getVersionKey,
  TEST_SAVE_KEY,
  TEST_VERSION_KEY,
} from './testGame.ts'

/** Los parámetros de una dirección, como los lee `main.tsx`. */
function queryOf(url: string): URLSearchParams {
  return new URL(url, 'https://egg-pocket.test').searchParams
}

describe('getSaveKey', () => {
  it('la partida de pruebas y la del juego se guardan en sitios distintos', () => {
    expect(TEST_SAVE_KEY).not.toBe(SAVE_KEY)
  })

  it.each(['/', '/?galeria', '/?utm_source=gmail', `/?${SKIP_INTRO_PARAM}`])(
    'en %s usa la partida del juego',
    (url) => {
      expect(getSaveKey(queryOf(url))).toBe(SAVE_KEY)
    },
  )

  it.each(['/?pruebas', '/?pruebas=', '/?utm_source=gmail&pruebas'])(
    'en %s usa la partida de pruebas',
    (url) => {
      expect(getSaveKey(queryOf(url))).toBe(TEST_SAVE_KEY)
    },
  )

  it('con la hora cambiada usa siempre la partida de pruebas', () => {
    expect(getSaveKey(queryOf(`/?${TEST_MOMENT_PARAM}=night`))).toBe(
      TEST_SAVE_KEY,
    )
  })
})

describe('getVersionKey', () => {
  it('la versión de pruebas y la del juego se guardan en sitios distintos', () => {
    expect(TEST_VERSION_KEY).not.toBe(VERSION_KEY)
  })

  it.each(['/', '/?galeria', '/?utm_source=gmail'])(
    'en %s usa la versión del juego',
    (url) => {
      expect(getVersionKey(queryOf(url))).toBe(VERSION_KEY)
    },
  )

  it.each(['/?pruebas', getTestGameUrl(null), getTestGameUrl('night')])(
    'en %s usa la versión de pruebas',
    (url) => {
      expect(getVersionKey(queryOf(url))).toBe(TEST_VERSION_KEY)
    },
  )
})

describe('getTestGameUrl', () => {
  it.each([null, ...TEST_MOMENTS])(
    'solo se salta la intro si se pide (momento: %s)',
    (moment) => {
      expect(queryOf(getTestGameUrl(moment)).has(SKIP_INTRO_PARAM)).toBe(false)

      const query = queryOf(getTestGameUrl(moment, true))
      expect(query.has(SKIP_INTRO_PARAM)).toBe(true)
      expect(getSaveKey(query)).toBe(TEST_SAVE_KEY)
      expect(parseTestMoment(query.get(TEST_MOMENT_PARAM))).toBe(moment)
    },
  )

  it.each([null, ...TEST_MOMENTS])(
    'el juego de dentro usa la partida de pruebas (momento: %s)',
    (moment) => {
      expect(getSaveKey(queryOf(getTestGameUrl(moment)))).toBe(TEST_SAVE_KEY)
    },
  )

  it.each([null, ...TEST_MOMENTS])(
    'abre el juego en el momento elegido (momento: %s)',
    (moment) => {
      const query = queryOf(getTestGameUrl(moment))

      expect(parseTestMoment(query.get(TEST_MOMENT_PARAM))).toBe(moment)
    },
  )

  it.each([null, ...TEST_MOMENTS])(
    'abre el juego, no otra página de pruebas dentro (momento: %s)',
    (moment) => {
      const query = queryOf(getTestGameUrl(moment))

      expect(query.has('pruebas')).toBe(false)
      expect(query.has('galeria')).toBe(false)
    },
  )
})
