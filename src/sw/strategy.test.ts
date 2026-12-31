import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  activateCaches,
  ASSETS_CACHE_NAME,
  cacheRuntimeUrls,
  getShellCacheName,
  handleFetchRequest,
  installShell,
  isCacheUrlsMessage,
  NAVIGATION_KEY,
  NETWORK_TIMEOUT_MS,
  shouldHandleRequest,
} from './strategy.ts'
import type { ServiceWorkerConfig } from './strategy.ts'

const ORIGIN = 'https://egg-pocket.test'

function createMemoryCacheStorage(): {
  storage: CacheStorage
  store: Map<string, Map<string, Response>>
} {
  const store = new Map<string, Map<string, Response>>()

  function getOrCreate(name: string): Map<string, Response> {
    let entries = store.get(name)
    if (entries === undefined) {
      entries = new Map()
      store.set(name, entries)
    }
    return entries
  }

  function normalizeKey(input: RequestInfo | URL): string {
    const raw =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.href
          : input.url
    return new URL(raw, ORIGIN).pathname + new URL(raw, ORIGIN).search
  }

  const storage: CacheStorage = {
    async open(cacheName: string): Promise<Cache> {
      const entries = getOrCreate(cacheName)
      return {
        async match(request: RequestInfo | URL) {
          const hit = entries.get(normalizeKey(request))
          return hit ? hit.clone() : undefined
        },
        async put(request: RequestInfo | URL, response: Response) {
          entries.set(normalizeKey(request), response.clone())
        },
        async delete(request: RequestInfo | URL) {
          return entries.delete(normalizeKey(request))
        },
        async keys() {
          return [...entries.keys()].map(
            (key) => new Request(new URL(key, ORIGIN)),
          )
        },
        async matchAll() {
          return [...entries.values()].map((res) => res.clone())
        },
        async add() {
          throw new Error('Not implemented')
        },
        async addAll() {
          throw new Error('Not implemented')
        },
      }
    },
    async has(cacheName: string) {
      return store.has(cacheName)
    },
    async delete(cacheName: string) {
      return store.delete(cacheName)
    },
    async keys() {
      return [...store.keys()]
    },
    async match(request: RequestInfo | URL) {
      const key = normalizeKey(request)
      for (const entries of store.values()) {
        const hit = entries.get(key)
        if (hit) return hit.clone()
      }
      return undefined
    },
  }

  return { storage, store }
}

/** Como el de arriba, pero sin espacio: guardar siempre da error. */
function createFullStorage(): ReturnType<typeof createMemoryCacheStorage> {
  const memory = createMemoryCacheStorage()
  const open = memory.storage.open.bind(memory.storage)
  memory.storage.open = async (name) => ({
    ...(await open(name)),
    async put() {
      throw new DOMException('Sin espacio', 'QuotaExceededError')
    },
  })
  return memory
}

function makeConfig(
  overrides?: Partial<ServiceWorkerConfig>,
): ServiceWorkerConfig {
  return {
    version: 'v1',
    shellUrls: [
      '/',
      '/manifest.webmanifest',
      '/assets/index-aaa.js',
      '/assets/index-bbb.css',
      '/assets/intro-eyes-ccc.webp',
    ],
    validAssetUrls: [
      '/assets/index-aaa.js',
      '/assets/index-bbb.css',
      '/assets/intro-eyes-ccc.webp',
      '/assets/charmander-normal-ddd.webp',
    ],
    ...overrides,
  }
}

/** La página principal, como la devuelve el servidor cuando falta un archivo. */
function makePage(entry: string): Response {
  return new Response(`<script type="module" src="${entry}"></script>`, {
    status: 200,
    headers: { 'Content-Type': 'text/html' },
  })
}

function makeNavigateRequest(path = '/'): Request {
  // En Node, `new Request` no permite fijar `mode: 'navigate'`; lo añadimos a la vista.
  const request = new Request(`${ORIGIN}${path}`)
  Object.defineProperty(request, 'mode', { value: 'navigate' })
  return request
}

afterEach(() => {
  vi.useRealTimers()
})

describe('getShellCacheName', () => {
  it('incluye la versión en el nombre de la caché del shell', () => {
    expect(getShellCacheName('abc123')).toBe('egg-pocket-shell-abc123')
  })
})

describe('shouldHandleRequest', () => {
  it('acepta navegaciones y recursos del juego en el mismo origen', () => {
    expect(shouldHandleRequest(makeNavigateRequest('/'), ORIGIN)).toBe(true)
    expect(
      shouldHandleRequest(makeNavigateRequest('/?sin-intro'), ORIGIN),
    ).toBe(true)
    expect(
      shouldHandleRequest(
        new Request(`${ORIGIN}/assets/charmander-normal-ddd.webp`),
        ORIGIN,
      ),
    ).toBe(true)
    expect(
      shouldHandleRequest(
        new Request(`${ORIGIN}/manifest.webmanifest`),
        ORIGIN,
      ),
    ).toBe(true)
  })

  it('ignora métodos no GET, otros orígenes, /sw.js y rutas de desarrollo', () => {
    expect(
      shouldHandleRequest(
        new Request(`${ORIGIN}/api`, { method: 'POST' }),
        ORIGIN,
      ),
    ).toBe(false)
    expect(
      shouldHandleRequest(
        new Request('https://otro-dominio.test/assets/a.js'),
        ORIGIN,
      ),
    ).toBe(false)
    expect(shouldHandleRequest(new Request(`${ORIGIN}/sw.js`), ORIGIN)).toBe(
      false,
    )
    expect(shouldHandleRequest(makeNavigateRequest('/?pruebas'), ORIGIN)).toBe(
      false,
    )
    expect(shouldHandleRequest(makeNavigateRequest('/?galeria'), ORIGIN)).toBe(
      false,
    )
    expect(
      shouldHandleRequest(
        new Request(`${ORIGIN}/assets/TestPage-123.js`),
        ORIGIN,
      ),
    ).toBe(false)
    expect(
      shouldHandleRequest(
        new Request(`${ORIGIN}/assets/Gallery-456.js`),
        ORIGIN,
      ),
    ).toBe(false)
  })
})

describe('installShell', () => {
  it('precachea el shell usando no-cache para archivos sin hash', async () => {
    const { storage, store } = createMemoryCacheStorage()
    const config = makeConfig()
    const calls: Array<{ input: string; cache?: RequestCache }> = []

    await installShell(
      storage,
      async (input, init) => {
        const url = typeof input === 'string' ? input : input.url
        calls.push({ input: url, cache: init?.cache })
        return new Response(`body:${url}`, { status: 200 })
      },
      config,
    )

    const shellEntries = store.get(getShellCacheName('v1'))
    expect([...(shellEntries?.keys() ?? [])].sort()).toEqual(
      [...config.shellUrls].sort(),
    )
    expect(calls.find((c) => c.input === '/')?.cache).toBe('no-cache')
    expect(calls.find((c) => c.input === '/manifest.webmanifest')?.cache).toBe(
      'no-cache',
    )
    expect(calls.find((c) => c.input === '/assets/index-aaa.js')?.cache).toBe(
      undefined,
    )
  })

  it('reutiliza /assets/* ya cacheados sin volver a pedirlos a la red', async () => {
    const { storage, store } = createMemoryCacheStorage()
    const assetsCache = await storage.open(ASSETS_CACHE_NAME)
    await assetsCache.put(
      '/assets/intro-eyes-ccc.webp',
      new Response('cached-eyes', { status: 200 }),
    )

    const requested: string[] = []
    await installShell(
      storage,
      async (input) => {
        const url = typeof input === 'string' ? input : input.url
        requested.push(url)
        return new Response(`net:${url}`, { status: 200 })
      },
      makeConfig(),
    )

    expect(requested).not.toContain('/assets/intro-eyes-ccc.webp')
    const saved = await store
      .get(getShellCacheName('v1'))
      ?.get('/assets/intro-eyes-ccc.webp')
      ?.text()
    expect(saved).toBe('cached-eyes')
  })

  it('falla de forma atómica si algún archivo del shell devuelve error', async () => {
    const { storage } = createMemoryCacheStorage()

    await expect(
      installShell(
        storage,
        async (input) => {
          const url = typeof input === 'string' ? input : input.url
          return new Response('err', {
            status: url.includes('index-bbb.css') ? 500 : 200,
          })
        },
        makeConfig(),
      ),
    ).rejects.toThrow(/index-bbb\.css/)
  })
})

describe('activateCaches', () => {
  it('elimina shells antiguos y purga solo assets con hash obsoleto', async () => {
    const { storage, store } = createMemoryCacheStorage()
    const oldShell = await storage.open(getShellCacheName('v0'))
    await oldShell.put('/', new Response('old-html', { status: 200 }))
    const currentShell = await storage.open(getShellCacheName('v1'))
    await currentShell.put('/', new Response('new-html', { status: 200 }))
    const otherCache = await storage.open('otra-cache-externa')
    await otherCache.put('/', new Response('keep', { status: 200 }))

    const assetsCache = await storage.open(ASSETS_CACHE_NAME)
    await assetsCache.put(
      '/assets/obsoleto-000.js',
      new Response('bye', { status: 200 }),
    )
    await assetsCache.put(
      '/assets/charmander-normal-ddd.webp',
      new Response('keep-sprite', { status: 200 }),
    )
    await assetsCache.put(
      '/icon-192.png',
      new Response('keep-icon', { status: 200 }),
    )

    await activateCaches(storage, makeConfig())

    expect(store.has(getShellCacheName('v0'))).toBe(false)
    expect(store.has(getShellCacheName('v1'))).toBe(true)
    expect(store.has('otra-cache-externa')).toBe(true)

    const remainingAssets = [...(store.get(ASSETS_CACHE_NAME)?.keys() ?? [])]
    expect(remainingAssets).not.toContain('/assets/obsoleto-000.js')
    expect(remainingAssets).toContain('/assets/charmander-normal-ddd.webp')
    expect(remainingAssets).toContain('/icon-192.png')
  })
})

describe('handleFetchRequest', () => {
  it('navegación online devuelve la respuesta fresca sin sobrescribir el shell', async () => {
    const { storage } = createMemoryCacheStorage()
    const config = makeConfig()
    const shell = await storage.open(getShellCacheName('v1'))
    await shell.put(NAVIGATION_KEY, new Response('cached-v1', { status: 200 }))

    const response = await handleFetchRequest(
      makeNavigateRequest('/'),
      storage,
      async (_input, init) => {
        expect(init?.cache).toBe('no-cache')
        return new Response('fresh-v2', { status: 200 })
      },
      config,
      ORIGIN,
    )

    expect(await response.text()).toBe('fresh-v2')
    expect(await (await shell.match(NAVIGATION_KEY))?.text()).toBe('cached-v1')
  })

  it('navegación offline devuelve la copia guardada incluso con parámetros', async () => {
    const { storage } = createMemoryCacheStorage()
    const config = makeConfig()
    const shell = await storage.open(getShellCacheName('v1'))
    await shell.put(NAVIGATION_KEY, new Response('cached-v1', { status: 200 }))

    const response = await handleFetchRequest(
      makeNavigateRequest('/?sin-intro'),
      storage,
      async () => {
        throw new TypeError('Failed to fetch')
      },
      config,
      ORIGIN,
    )

    expect(await response.text()).toBe('cached-v1')
  })

  it('navegación con mala cobertura aborta la espera al timeout y devuelve la copia', async () => {
    vi.useFakeTimers()
    const { storage } = createMemoryCacheStorage()
    const config = makeConfig({ networkTimeoutMs: 500 })
    const shell = await storage.open(getShellCacheName('v1'))
    await shell.put(
      NAVIGATION_KEY,
      new Response('cached-fast', { status: 200 }),
    )

    let aborted = false
    const promise = handleFetchRequest(
      makeNavigateRequest('/'),
      storage,
      async (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            aborted = true
            reject(new DOMException('Aborted', 'AbortError'))
          })
        }),
      config,
      ORIGIN,
    )

    await vi.advanceTimersByTimeAsync(500)
    const response = await promise

    expect(aborted).toBe(true)
    expect(await response.text()).toBe('cached-fast')
    expect(NETWORK_TIMEOUT_MS).toBe(3_000)
  })

  it('navegación sin copia previa espera a la red sin abortar', async () => {
    vi.useFakeTimers()
    const { storage } = createMemoryCacheStorage()
    const config = makeConfig({ networkTimeoutMs: 100 })
    let aborted = false

    const promise = handleFetchRequest(
      makeNavigateRequest('/'),
      storage,
      async (_input, init) =>
        new Promise<Response>((resolve) => {
          init?.signal?.addEventListener('abort', () => {
            aborted = true
          })
          setTimeout(
            () => resolve(new Response('late-fresh', { status: 200 })),
            500,
          )
        }),
      config,
      ORIGIN,
    )

    await vi.advanceTimersByTimeAsync(500)
    const response = await promise

    expect(aborted).toBe(false)
    expect(await response.text()).toBe('late-fresh')
  })

  it('navegación con error HTTP 500 usa la copia guardada', async () => {
    const { storage } = createMemoryCacheStorage()
    const config = makeConfig()
    const shell = await storage.open(getShellCacheName('v1'))
    await shell.put(NAVIGATION_KEY, new Response('cached-ok', { status: 200 }))

    const response = await handleFetchRequest(
      makeNavigateRequest('/'),
      storage,
      async () => new Response('server-error', { status: 500 }),
      config,
      ORIGIN,
    )

    expect(await response.text()).toBe('cached-ok')
  })

  it('/assets/* usa Cache-First y solo guarda respuestas 200', async () => {
    const { storage, store } = createMemoryCacheStorage()
    const config = makeConfig()
    const spriteUrl = `${ORIGIN}/assets/charmander-normal-ddd.webp`

    const fetchFn = vi.fn(
      async () => new Response('sprite-bin', { status: 200 }),
    )
    const first = await handleFetchRequest(
      new Request(spriteUrl),
      storage,
      fetchFn,
      config,
      ORIGIN,
    )
    const second = await handleFetchRequest(
      new Request(spriteUrl),
      storage,
      fetchFn,
      config,
      ORIGIN,
    )

    expect(await first.text()).toBe('sprite-bin')
    expect(await second.text()).toBe('sprite-bin')
    expect(fetchFn).toHaveBeenCalledTimes(1)

    // Un 206 Partial Content o 404 no deben guardarse en Cache Storage.
    await handleFetchRequest(
      new Request(`${ORIGIN}/assets/intro-music-eee.m4a`),
      storage,
      async () => new Response('partial', { status: 206 }),
      config,
      ORIGIN,
    )
    await handleFetchRequest(
      new Request(`${ORIGIN}/assets/missing.webp`),
      storage,
      async () => new Response('nope', { status: 404 }),
      config,
      ORIGIN,
    )

    const assetKeys = [...(store.get(ASSETS_CACHE_NAME)?.keys() ?? [])]
    expect(assetKeys).toEqual(['/assets/charmander-normal-ddd.webp'])
  })

  it('recursos estáticos de raíz (manifest, iconos) usan red con fallback a caché', async () => {
    const { storage } = createMemoryCacheStorage()
    const config = makeConfig()
    const shell = await storage.open(getShellCacheName('v1'))
    await shell.put(
      '/manifest.webmanifest',
      new Response('cached-manifest', { status: 200 }),
    )

    const offline = await handleFetchRequest(
      new Request(`${ORIGIN}/manifest.webmanifest`),
      storage,
      async () => {
        throw new TypeError('offline')
      },
      config,
      ORIGIN,
    )
    expect(await offline.text()).toBe('cached-manifest')

    const online = await handleFetchRequest(
      new Request(`${ORIGIN}/manifest.webmanifest`),
      storage,
      async () => new Response('fresh-manifest', { status: 200 }),
      config,
      ORIGIN,
    )
    expect(await online.text()).toBe('fresh-manifest')
  })
})

describe('cacheRuntimeUrls e isCacheUrlsMessage', () => {
  it('valida estrictamente el mensaje CACHE_URLS', () => {
    expect(
      isCacheUrlsMessage({ type: 'CACHE_URLS', urls: ['/assets/a.webp'] }),
    ).toBe(true)
    expect(isCacheUrlsMessage({ type: 'OTHER', urls: [] })).toBe(false)
    expect(isCacheUrlsMessage({ type: 'CACHE_URLS', urls: [123] })).toBe(false)
    expect(isCacheUrlsMessage(null)).toBe(false)
  })

  it('cachea solo /assets/* del mismo origen no cacheados ni de desarrollo', async () => {
    const { storage, store } = createMemoryCacheStorage()
    const assetsCache = await storage.open(ASSETS_CACHE_NAME)
    await assetsCache.put(
      '/assets/already.webp',
      new Response('exists', { status: 200 }),
    )

    const requested: string[] = []
    await cacheRuntimeUrls(
      [
        `${ORIGIN}/assets/already.webp`,
        `${ORIGIN}/assets/charmander-happy.webp`,
        `${ORIGIN}/assets/fail.webp`,
        `${ORIGIN}/assets/TestPage-123.js`,
        `${ORIGIN}/assets/Gallery-456.js`,
        `${ORIGIN}/icon-192.png`,
        'https://otro.test/assets/externo.webp',
      ],
      storage,
      async (input) => {
        const url = typeof input === 'string' ? input : input.url
        requested.push(url)
        if (url.includes('fail.webp')) throw new TypeError('offline')
        return new Response('ok', { status: 200 })
      },
      ORIGIN,
    )

    expect(requested).toEqual([
      '/assets/charmander-happy.webp',
      '/assets/fail.webp',
    ])
    expect([...(store.get(ASSETS_CACHE_NAME)?.keys() ?? [])].sort()).toEqual([
      '/assets/already.webp',
      '/assets/charmander-happy.webp',
    ])
  })
})

describe('cuando el servidor contesta con la página en vez del archivo', () => {
  const asPage = async () => makePage('/assets/index-new.js')

  it('no la guarda como si fuera un dibujo', async () => {
    const { storage, store } = createMemoryCacheStorage()

    await handleFetchRequest(
      new Request(`${ORIGIN}/assets/charmander-normal-ddd.webp`),
      storage,
      asPage,
      makeConfig(),
      ORIGIN,
    )
    await cacheRuntimeUrls(['/assets/oak.webp'], storage, asPage, ORIGIN)

    expect(store.get(ASSETS_CACHE_NAME)?.size ?? 0).toBe(0)
  })

  it('no da por buena la instalación', async () => {
    const { storage } = createMemoryCacheStorage()

    await expect(installShell(storage, asPage, makeConfig())).rejects.toThrow(
      '/assets/',
    )
  })

  it('lo vuelve a pedir sin usar lo que guardó el navegador', async () => {
    const { storage } = createMemoryCacheStorage()

    const response = await handleFetchRequest(
      new Request(`${ORIGIN}/assets/index-new.js`),
      storage,
      async (_input, init) =>
        init?.cache === 'reload'
          ? new Response('código', { status: 200 })
          : makePage('/assets/index-new.js'),
      makeConfig(),
      ORIGIN,
    )

    expect(await response.text()).toBe('código')
  })
})

describe('una página nueva solo se abre con su código', () => {
  async function openNewVersion(
    getEntry: (signal?: AbortSignal | null) => Promise<Response>,
  ) {
    const { storage, store } = createMemoryCacheStorage()
    const shell = await storage.open(getShellCacheName('v1'))
    await shell.put(NAVIGATION_KEY, new Response('copia', { status: 200 }))
    const response = handleFetchRequest(
      makeNavigateRequest('/'),
      storage,
      async (input, init) =>
        input === '/assets/index-new.js'
          ? getEntry(init?.signal)
          : makePage('/assets/index-new.js'),
      makeConfig(),
      ORIGIN,
    )
    return { response, store }
  }

  it('si llega, abre la nueva y guarda el código', async () => {
    const { response, store } = await openNewVersion(
      async () => new Response('código', { status: 200 }),
    )

    expect(await (await response).text()).toContain('/assets/index-new.js')
    expect(store.get(ASSETS_CACHE_NAME)?.has('/assets/index-new.js')).toBe(true)
  })

  it.each([
    ['da error', async () => new Response('', { status: 404 })],
    ['llega la página en su lugar', async () => makePage('/assets/x.js')],
    ['se corta la conexión', () => Promise.reject(new TypeError('offline'))],
  ])('si el código %s, abre la copia', async (_case, getEntry) => {
    const { response, store } = await openNewVersion(getEntry)

    expect(await (await response).text()).toBe('copia')
    expect(store.get(ASSETS_CACHE_NAME)?.size ?? 0).toBe(0)
  })

  it('si el código tarda más de la cuenta, abre la copia', async () => {
    vi.useFakeTimers()
    const { response } = await openNewVersion(() => new Promise(() => {}))
    await vi.advanceTimersByTimeAsync(NETWORK_TIMEOUT_MS)

    expect(await (await response).text()).toBe('copia')
  })
})

describe('cuando el móvil no tiene sitio para guardar', () => {
  it.each([
    ['un dibujo', '/assets/charmander-normal-ddd.webp'],
    ['un icono', '/icon-192.png'],
  ])('%s se ve igual', async (_case, path) => {
    const { storage } = createFullStorage()

    const response = await handleFetchRequest(
      new Request(`${ORIGIN}${path}`),
      storage,
      async () => new Response('contenido', { status: 200 }),
      makeConfig(),
      ORIGIN,
    )

    expect(await response.text()).toBe('contenido')
  })

  it('la versión nueva se abre igual', async () => {
    const { storage, store } = createFullStorage()
    store.set(
      getShellCacheName('v1'),
      new Map([[NAVIGATION_KEY, new Response('copia', { status: 200 })]]),
    )

    const response = await handleFetchRequest(
      makeNavigateRequest('/'),
      storage,
      async (input) =>
        input === '/assets/index-new.js'
          ? new Response('código', { status: 200 })
          : makePage('/assets/index-new.js'),
      makeConfig(),
      ORIGIN,
    )

    expect(await response.text()).toContain('/assets/index-new.js')
  })
})

describe('lo que vendrá: nube, minijuegos y combates', () => {
  it.each([
    `${ORIGIN}/api/combates`,
    `${ORIGIN}/api/partida.json`,
    'https://proyecto.supabase.co/rest/v1/partidas',
  ])('no toca los datos de un servidor: %s', (url) => {
    expect(shouldHandleRequest(new Request(url), ORIGIN)).toBe(false)
  })

  it('al volver de iniciar sesión, abre el juego sin guardar esa dirección', async () => {
    const { storage, store } = createMemoryCacheStorage()
    const shell = await storage.open(getShellCacheName('v1'))
    await shell.put(NAVIGATION_KEY, new Response('copia', { status: 200 }))

    const response = await handleFetchRequest(
      makeNavigateRequest('/?code=secreto'),
      storage,
      async () => new Response('juego', { status: 200 }),
      makeConfig(),
      ORIGIN,
    )

    expect(await response.text()).toBe('juego')
    const saved = [...store.values()].flatMap((cache) => [...cache.keys()])
    expect(saved).toEqual([NAVIGATION_KEY])
  })

  it('un minijuego que ya se abrió funciona sin conexión y sobrevive a una versión que no lo cambia', async () => {
    const { storage } = createMemoryCacheStorage()
    const chunk = '/assets/BerryGame-aaa.js'
    const open = (fetchFn: () => Promise<Response>) =>
      handleFetchRequest(
        new Request(`${ORIGIN}${chunk}`),
        storage,
        fetchFn,
        makeConfig(),
        ORIGIN,
      )
    const offline = () => Promise.reject(new TypeError('offline'))

    await open(async () => new Response('minijuego', { status: 200 }))
    await activateCaches(
      storage,
      makeConfig({ version: 'v2', validAssetUrls: [chunk] }),
    )
    expect(await (await open(offline)).text()).toBe('minijuego')

    // Si la versión nueva lo cambia, el viejo se borra.
    await activateCaches(
      storage,
      makeConfig({ version: 'v3', validAssetUrls: ['/assets/BerryGame-b.js'] }),
    )
    await expect(open(offline)).rejects.toThrow('offline')
  })
})
