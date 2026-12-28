import { describe, expect, it } from 'vitest'
import { createCreature } from '../game/creature.ts'
import type { SaveData } from '../game/types.ts'
import {
  createLocalVersionStore,
  hasSavedProgress,
  shouldShowUpdateScreen,
  VERSION_KEY,
} from './appVersion.ts'
import { SAVE_KEY } from './localRepository.ts'

const EMPTY_SAVE: SaveData = {
  version: 1,
  playerName: null,
  lastVisitAt: null,
  creature: null,
}

function createMemoryStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial))
  return {
    map,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value)
    },
  }
}

describe('hasSavedProgress', () => {
  it('es false en una partida nueva sin datos', () => {
    expect(hasSavedProgress(EMPTY_SAVE)).toBe(false)
  })

  it('es true si ya hay nombre, criatura o última visita', () => {
    expect(hasSavedProgress({ ...EMPTY_SAVE, playerName: 'Ash' })).toBe(true)
    expect(
      hasSavedProgress({
        ...EMPTY_SAVE,
        creature: createCreature('c1', 'charmander', 1_000),
      }),
    ).toBe(true)
    expect(hasSavedProgress({ ...EMPTY_SAVE, lastVisitAt: 1_000 })).toBe(true)
  })
})

describe('shouldShowUpdateScreen', () => {
  it('no sale al instalar por primera vez (sin versión vista ni progreso)', () => {
    expect(shouldShowUpdateScreen(null, 'v1', false)).toBe(false)
  })

  it('sale una vez si ya había partida guardada antes de guardar versiones', () => {
    expect(shouldShowUpdateScreen(null, 'v1', true)).toBe(true)
  })

  it('sale cuando el juego ha cambiado y hay partida guardada', () => {
    expect(shouldShowUpdateScreen('v1', 'v2', true)).toBe(true)
  })

  it('no sale sin partida guardada, aunque haya una versión vieja apuntada', () => {
    expect(shouldShowUpdateScreen('v1', 'v2', false)).toBe(false)
  })

  it('no sale al volver a abrir con la misma versión (incluye cambios solo de docs)', () => {
    expect(shouldShowUpdateScreen('v2', 'v2', true)).toBe(false)
    expect(shouldShowUpdateScreen('v2', 'v2', false)).toBe(false)
  })

  it('si se han fusionado varias PR, sale una sola vez al comparar con la versión actual', () => {
    const store = createLocalVersionStore(
      createMemoryStorage({ [VERSION_KEY]: 'v1' }),
    )

    expect(shouldShowUpdateScreen(store.getSeenVersion(), 'v5', true)).toBe(
      true,
    )
    store.setSeenVersion('v5')
    expect(shouldShowUpdateScreen(store.getSeenVersion(), 'v5', true)).toBe(
      false,
    )
  })
})

describe('createLocalVersionStore', () => {
  it('usa una clave distinta a la de la partida', () => {
    expect(VERSION_KEY).not.toBe(SAVE_KEY)
  })

  it('lee y guarda usando solo getItem y setItem', () => {
    const storage = createMemoryStorage()
    const store = createLocalVersionStore(storage)

    expect(store.getSeenVersion()).toBeNull()
    store.setSeenVersion('abc123def456')
    expect(store.getSeenVersion()).toBe('abc123def456')
    expect(storage.map.get(VERSION_KEY)).toBe('abc123def456')
  })

  it('admite una clave personalizada para las pruebas', () => {
    const storage = createMemoryStorage()
    const store = createLocalVersionStore(storage, 'egg-pocket:custom-version')

    store.setSeenVersion('prev')
    expect(store.getSeenVersion()).toBe('prev')
    expect(storage.map.has(VERSION_KEY)).toBe(false)
  })

  it('trata una cadena vacía como ausencia de versión', () => {
    const storage = createMemoryStorage({ [VERSION_KEY]: '' })
    const store = createLocalVersionStore(storage)

    expect(store.getSeenVersion()).toBeNull()
  })

  it('no rompe la app si el almacenamiento lanza un error', () => {
    const throwingStorage = {
      getItem: () => {
        throw new Error('storage disabled')
      },
      setItem: () => {
        throw new Error('quota exceeded')
      },
    }
    const store = createLocalVersionStore(throwingStorage)

    expect(store.getSeenVersion()).toBeNull()
    expect(() => store.setSeenVersion('v2')).not.toThrow()
  })
})
