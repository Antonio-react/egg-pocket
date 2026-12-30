import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

describe('registro y sincronización del service worker', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('no registra el service worker fuera de producción', async () => {
    const register = vi.fn()
    vi.stubGlobal('navigator', {
      serviceWorker: {
        register,
        ready: Promise.resolve({ active: null }),
        controller: null,
      },
    })

    const { registerServiceWorker } = await import('./register.ts')
    registerServiceWorker({
      isProd: false,
      getPreloadedUrls: () => [],
    })

    expect(register).not.toHaveBeenCalled()
  })

  it('registra /sw.js con updateViaCache none y sincroniza al estar listo sin recargar', async () => {
    const postMessage = vi.fn()
    const addEventListener = vi.fn()
    const register = vi.fn(async () => ({}))
    const ready = Promise.resolve({ active: { postMessage } })

    vi.stubGlobal('navigator', {
      serviceWorker: {
        register,
        ready,
        controller: null,
        addEventListener,
      },
    })

    const { registerServiceWorker } = await import('./register.ts')
    registerServiceWorker({
      isProd: true,
      getPreloadedUrls: () => ['/assets/charmander-normal-123.webp'],
    })

    await ready
    await Promise.resolve()

    expect(register).toHaveBeenCalledWith('/sw.js', { updateViaCache: 'none' })
    expect(postMessage).toHaveBeenCalledWith({
      type: 'CACHE_URLS',
      urls: ['/assets/charmander-normal-123.webp'],
    })
    // El juego abierto de fondo no debe recargarse al detectar un SW nuevo.
    expect(addEventListener).not.toHaveBeenCalledWith(
      'controllerchange',
      expect.anything(),
    )
  })

  it('no lanza error si el navegador rechaza el registro', async () => {
    const register = vi.fn(async () => {
      throw new Error('blocked')
    })
    vi.stubGlobal('navigator', {
      serviceWorker: {
        register,
        ready: new Promise(() => {}),
        controller: null,
      },
    })

    const { registerServiceWorker } = await import('./register.ts')
    expect(() =>
      registerServiceWorker({
        isProd: true,
        getPreloadedUrls: () => [],
      }),
    ).not.toThrow()
    await Promise.resolve()
    expect(register).toHaveBeenCalledTimes(1)
  })

  it('syncPreloadedAssets solo envía cada URL una vez', async () => {
    const postMessage = vi.fn()
    vi.stubGlobal('navigator', {
      serviceWorker: {
        controller: { postMessage },
        ready: Promise.resolve({ active: { postMessage } }),
      },
    })

    const { syncPreloadedAssets } = await import('./register.ts')
    syncPreloadedAssets(['/assets/a.webp', '/assets/b.webp'])
    syncPreloadedAssets(['/assets/b.webp', '/assets/c.webp'])
    syncPreloadedAssets(['/assets/a.webp', '/assets/c.webp'])

    expect(postMessage).toHaveBeenCalledTimes(2)
    expect(postMessage).toHaveBeenNthCalledWith(1, {
      type: 'CACHE_URLS',
      urls: ['/assets/a.webp', '/assets/b.webp'],
    })
    expect(postMessage).toHaveBeenNthCalledWith(2, {
      type: 'CACHE_URLS',
      urls: ['/assets/c.webp'],
    })
  })
})
