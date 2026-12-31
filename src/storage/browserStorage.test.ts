import { afterEach, describe, expect, it, vi } from 'vitest'
import { createLocalVersionStore } from './appVersion.ts'
import { getBrowserStorage, StorageBlockedError } from './browserStorage.ts'
import { createLocalRepository } from './localRepository.ts'

afterEach(() => {
  vi.unstubAllGlobals()
})

/** Un navegador que da error solo con mirar `localStorage`, como al bloquear los datos. */
function blockStorage() {
  vi.stubGlobal('window', {
    get localStorage() {
      throw new DOMException('Bloqueado', 'SecurityError')
    },
  })
}

describe('getBrowserStorage', () => {
  it('es el del navegador si se puede usar', () => {
    const localStorage = { getItem: () => null, setItem: () => {} }
    vi.stubGlobal('window', { localStorage })

    expect(getBrowserStorage()).toBe(localStorage)
  })

  it.each([
    ['da error al mirarlo', blockStorage],
    ['no existe', () => vi.stubGlobal('window', { localStorage: null })],
  ])('si %s, no falla hasta que se carga o se guarda', async (_case, block) => {
    block()
    const repository = createLocalRepository(getBrowserStorage())

    await expect(repository.load()).rejects.toThrow(StorageBlockedError)
    await expect(
      repository.save({
        version: 1,
        playerName: null,
        lastVisitAt: null,
        creature: null,
      }),
    ).rejects.toThrow(StorageBlockedError)
  })

  it('sin datos, la versión vista no rompe nada', () => {
    blockStorage()
    const store = createLocalVersionStore(getBrowserStorage())

    expect(store.getSeenVersion()).toBeNull()
    expect(() => store.setSeenVersion('v1')).not.toThrow()
  })
})
