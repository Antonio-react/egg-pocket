import { isValidElement } from 'react'
import type { ReactElement, ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getTestGameUrl, TEST_SAVE_KEY } from './dev/testGame.ts'
import type { SaveData } from './game/types.ts'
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

  const root = render.mock.lastCall?.[0]
  if (!isValidElement<{ children: ReactElement }>(root)) {
    throw new Error('La web no ha pintado nada')
  }
  const screen = root.props.children as ReactElement<{
    repository: SaveRepository
  }>
  return { items, repository: screen.props.repository }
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
    const { items, repository } = await openAt('/')

    expect((await repository.load()).playerName).toBe('Antonio')
    await repository.save(saveOf('Nuevo'))

    expect(items.get(SAVE_KEY)).toBe(JSON.stringify(saveOf('Nuevo')))
    expect(items.get(TEST_SAVE_KEY)).toBe(TEST_SAVE)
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
      const { items, repository } = await openAt(url)

      expect((await repository.load()).playerName).toBe('Prueba')
      await repository.save(saveOf('Nuevo'))

      expect(items.get(TEST_SAVE_KEY)).toBe(JSON.stringify(saveOf('Nuevo')))
      expect(items.get(SAVE_KEY)).toBe(GAME_SAVE)
    },
  )
})
