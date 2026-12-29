import { isValidElement } from 'react'
import type { ReactElement, ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getTestGameUrl,
  TEST_SAVE_KEY,
  TEST_VERSION_KEY,
} from './dev/testGame.ts'
import type { SaveData } from './game/types.ts'
import { VERSION_KEY } from './storage/appVersion.ts'
import type { AppVersionStore } from './storage/appVersion.ts'
import { SAVE_KEY } from './storage/localRepository.ts'
import type { SaveRepository } from './storage/SaveRepository.ts'

const render = vi.fn<(node: ReactNode) => void>()
vi.mock('react-dom/client', () => ({ createRoot: () => ({ render }) }))

const realNow = Date.now

function saveOf(playerName: string): SaveData {
  return { version: 1, playerName, lastVisitAt: null, creature: null }
}

const GAME_SAVE = JSON.stringify(saveOf('Antonio'))
const TEST_SAVE = JSON.stringify(saveOf('Prueba'))

/** Arranca la web en esa dirección y devuelve la partida que recibe la pantalla. */
async function openAt(url: string) {
  const items = new Map([
    [SAVE_KEY, GAME_SAVE],
    [TEST_SAVE_KEY, TEST_SAVE],
    [VERSION_KEY, 'game-v1'],
    [TEST_VERSION_KEY, 'test-v1'],
  ])
  vi.stubGlobal('window', {
    location: { search: new URL(url, 'https://egg-pocket.test').search },
    localStorage: {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => items.set(key, value),
    },
  })
  vi.stubGlobal('document', { getElementById: () => ({}) })
  await import('./main.tsx')
  // La página de pruebas se baja aparte: hay que esperar a que llegue.
  await vi.dynamicImportSettled()

  const root = render.mock.lastCall?.[0]
  if (!isValidElement<{ children: ReactElement }>(root)) {
    throw new Error('La web no ha pintado nada')
  }
  const screen = root.props.children as ReactElement<{
    repository: SaveRepository
    versionStore: AppVersionStore
    skipIntro?: boolean
  }>
  return {
    items,
    skipIntro: screen.props.skipIntro,
    repository: screen.props.repository,
    versionStore: screen.props.versionStore,
  }
}

describe('qué partida abre cada dirección', () => {
  beforeEach(() => {
    vi.resetModules()
    render.mockClear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    // Con la hora cambiada, `main.tsx` sustituye el reloj.
    Date.now = realNow
  })

  it('el juego lee y guarda su partida, sin tocar la de pruebas', async () => {
    const { items, repository, versionStore } = await openAt('/')

    expect((await repository.load()).playerName).toBe('Antonio')
    await repository.save(saveOf('Nuevo'))
    expect(versionStore.getSeenVersion()).toBe('game-v1')
    versionStore.setSeenVersion('game-v2')

    expect(items.get(SAVE_KEY)).toBe(JSON.stringify(saveOf('Nuevo')))
    expect(items.get(TEST_SAVE_KEY)).toBe(TEST_SAVE)
    expect(items.get(VERSION_KEY)).toBe('game-v2')
    expect(items.get(TEST_VERSION_KEY)).toBe('test-v1')
  })

  it.each([
    ['/', false],
    ['/?utm_source=gmail', false],
    [getTestGameUrl(null), false],
    ['/?sin-intro', true],
    [getTestGameUrl('night', true), true],
  ])('en %s se salta la intro: %s', async (url, skipped) => {
    expect((await openAt(url)).skipIntro).toBe(skipped)
  })

  it.each([
    ['la página de pruebas', '/?pruebas'],
    ['el juego de dentro', getTestGameUrl(null)],
    ['el juego de dentro, de día', getTestGameUrl('day')],
    ['el juego de dentro, por la tarde', getTestGameUrl('afternoon')],
    ['el juego de dentro, de noche', getTestGameUrl('night')],
  ])(
    '%s lee y guarda la de pruebas, sin tocar la del juego',
    async (_name, url) => {
      const { items, repository, versionStore } = await openAt(url)

      expect((await repository.load()).playerName).toBe('Prueba')
      await repository.save(saveOf('Nuevo'))
      expect(versionStore.getSeenVersion()).toBe('test-v1')
      versionStore.setSeenVersion('test-v2')

      expect(items.get(TEST_SAVE_KEY)).toBe(JSON.stringify(saveOf('Nuevo')))
      expect(items.get(SAVE_KEY)).toBe(GAME_SAVE)
      expect(items.get(TEST_VERSION_KEY)).toBe('test-v2')
      expect(items.get(VERSION_KEY)).toBe('game-v1')
    },
  )
})
