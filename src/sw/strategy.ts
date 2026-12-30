/** Prefijo de la caché atómica del shell (una por versión). */
export const SHELL_CACHE_PREFIX = 'egg-pocket-shell-'

/** Caché compartida para recursos versionados y archivos estáticos bajo demanda. */
export const ASSETS_CACHE_NAME = 'egg-pocket-assets'

/** Clave canónica bajo la que se guarda la página principal en el shell. */
export const NAVIGATION_KEY = '/'

/**
 * Tiempo máximo de espera a la red cuando ya existe una copia guardada.
 * Con mala cobertura se prioriza abrir rápido la copia local.
 */
export const NETWORK_TIMEOUT_MS = 3_000

const DEV_ASSET_PATTERN = /^\/assets\/(?:TestPage|Gallery)-/

export interface ServiceWorkerConfig {
  readonly version: string
  readonly shellUrls: readonly string[]
  readonly validAssetUrls: readonly string[]
  readonly networkTimeoutMs?: number
}

export type FetchFn = (
  input: string | Request,
  init?: RequestInit,
) => Promise<Response>

export interface CacheUrlsMessage {
  readonly type: 'CACHE_URLS'
  readonly urls: readonly string[]
}

/** Nombre de la caché del shell para una versión concreta del build. */
export function getShellCacheName(version: string): string {
  return `${SHELL_CACHE_PREFIX}${version}`
}

function isDevAssetPath(pathname: string): boolean {
  return DEV_ASSET_PATTERN.test(pathname)
}

/** Decide si el service worker debe interceptar esta petición. */
export function shouldHandleRequest(request: Request, origin: string): boolean {
  if (request.method !== 'GET') return false

  const url = new URL(request.url)
  if (url.origin !== origin) return false
  if (url.pathname === '/sw.js') return false

  if (
    request.mode === 'navigate' &&
    (url.searchParams.has('pruebas') || url.searchParams.has('galeria'))
  ) {
    return false
  }

  if (isDevAssetPath(url.pathname)) return false
  return true
}

/** Comprueba en tiempo de ejecución si un mensaje entrante es `CACHE_URLS`. */
export function isCacheUrlsMessage(data: unknown): data is CacheUrlsMessage {
  if (typeof data !== 'object' || data === null) return false
  if (!('type' in data) || data.type !== 'CACHE_URLS') return false
  if (!('urls' in data) || !Array.isArray(data.urls)) return false
  return data.urls.every((item) => typeof item === 'string')
}

async function fetchWithTimeout(
  fetchFn: FetchFn,
  url: string,
  timeoutMs: number,
  cache?: RequestCache,
): Promise<Response> {
  const controller = new AbortController()
  let timerId: ReturnType<typeof setTimeout> | undefined

  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timerId = setTimeout(() => {
      controller.abort()
      reject(new Error(`Timeout de red tras ${timeoutMs} ms`))
    }, timeoutMs)
  })

  try {
    return await Promise.race([
      fetchFn(url, { cache, signal: controller.signal }),
      timeoutPromise,
    ])
  } finally {
    if (timerId !== undefined) clearTimeout(timerId)
  }
}

/**
 * Descarga de forma atómica el shell de la nueva versión.
 * Reutiliza los `/assets/*` que ya existan en caché para no gastar datos de nuevo.
 */
export async function installShell(
  caches: CacheStorage,
  fetchFn: FetchFn,
  config: ServiceWorkerConfig,
): Promise<void> {
  const shellCache = await caches.open(getShellCacheName(config.version))

  for (const url of config.shellUrls) {
    const isHashedAsset = url.startsWith('/assets/')
    if (isHashedAsset) {
      const existing = await caches.match(url)
      if (existing?.ok) {
        await shellCache.put(url, existing.clone())
        continue
      }
    }

    const response = await fetchFn(
      url,
      isHashedAsset ? undefined : { cache: 'no-cache' },
    )
    if (!response.ok) {
      throw new Error(`No se pudo cachear ${url} (HTTP ${response.status})`)
    }
    await shellCache.put(url, response)
  }
}

/**
 * Limpia shells de versiones anteriores y los `/assets/*` cuyo hash ya no
 * exista en el build actual. Conserva sprites vigentes e iconos de raíz.
 */
export async function activateCaches(
  caches: CacheStorage,
  config: ServiceWorkerConfig,
): Promise<void> {
  const currentShellName = getShellCacheName(config.version)
  const names = await caches.keys()

  for (const name of names) {
    if (name.startsWith(SHELL_CACHE_PREFIX) && name !== currentShellName) {
      await caches.delete(name)
    }
  }

  const validAssets = new Set(config.validAssetUrls)
  const assetsCache = await caches.open(ASSETS_CACHE_NAME)
  const keys = await assetsCache.keys()

  for (const request of keys) {
    const { pathname } = new URL(request.url)
    if (pathname.startsWith('/assets/') && !validAssets.has(pathname)) {
      await assetsCache.delete(request)
    }
  }
}

async function handleNavigationRequest(
  request: Request,
  caches: CacheStorage,
  fetchFn: FetchFn,
  config: ServiceWorkerConfig,
): Promise<Response> {
  const shellCache = await caches.open(getShellCacheName(config.version))
  const cached = await shellCache.match(NAVIGATION_KEY)

  // Primera vez sin copia local: se espera a la red sin abortar.
  if (cached === undefined) {
    return fetchFn(request.url, { cache: 'no-cache' })
  }

  const timeoutMs = config.networkTimeoutMs ?? NETWORK_TIMEOUT_MS
  try {
    // No se sobrescribe `NAVIGATION_KEY` aquí para mantener el shell atómico
    // hasta que el nuevo SW complete su `install`.
    const response = await fetchWithTimeout(
      fetchFn,
      request.url,
      timeoutMs,
      'no-cache',
    )
    return response.ok ? response : cached
  } catch {
    return cached
  }
}

async function handleAssetRequest(
  request: Request,
  pathname: string,
  caches: CacheStorage,
  fetchFn: FetchFn,
): Promise<Response> {
  const cached = await caches.match(pathname)
  if (cached !== undefined) return cached

  const response = await fetchFn(request)
  if (response.status === 200) {
    const assetsCache = await caches.open(ASSETS_CACHE_NAME)
    await assetsCache.put(pathname, response.clone())
  }
  return response
}

async function handleStaticRootRequest(
  request: Request,
  pathname: string,
  caches: CacheStorage,
  fetchFn: FetchFn,
  config: ServiceWorkerConfig,
): Promise<Response> {
  const cached = await caches.match(pathname)
  if (cached === undefined) {
    const response = await fetchFn(request.url, { cache: 'no-cache' })
    if (response.status === 200) {
      const assetsCache = await caches.open(ASSETS_CACHE_NAME)
      await assetsCache.put(pathname, response.clone())
    }
    return response
  }

  const timeoutMs = config.networkTimeoutMs ?? NETWORK_TIMEOUT_MS
  try {
    const response = await fetchWithTimeout(
      fetchFn,
      request.url,
      timeoutMs,
      'no-cache',
    )
    if (response.status === 200) {
      if (!config.shellUrls.includes(pathname)) {
        const assetsCache = await caches.open(ASSETS_CACHE_NAME)
        await assetsCache.put(pathname, response.clone())
      }
      return response
    }
    return cached
  } catch {
    return cached
  }
}

/** Atiende peticiones GET elegibles según su tipo de recurso. */
export async function handleFetchRequest(
  request: Request,
  caches: CacheStorage,
  fetchFn: FetchFn,
  config: ServiceWorkerConfig,
  _origin: string,
): Promise<Response> {
  if (request.mode === 'navigate') {
    return handleNavigationRequest(request, caches, fetchFn, config)
  }

  const { pathname } = new URL(request.url)
  if (pathname.startsWith('/assets/')) {
    return handleAssetRequest(request, pathname, caches, fetchFn)
  }

  return handleStaticRootRequest(request, pathname, caches, fetchFn, config)
}

/**
 * Guarda en `egg-pocket-assets` los `/assets/*` que la app ya está precargando,
 * evitando que la primera visita quede sin sprites si el SW aún no controlaba la pestaña.
 */
export async function cacheRuntimeUrls(
  urls: readonly string[],
  caches: CacheStorage,
  fetchFn: FetchFn,
  origin: string,
): Promise<void> {
  const assetsCache = await caches.open(ASSETS_CACHE_NAME)

  for (const rawUrl of urls) {
    let parsed: URL
    try {
      parsed = new URL(rawUrl, origin)
    } catch {
      continue
    }

    if (parsed.origin !== origin) continue
    if (!parsed.pathname.startsWith('/assets/')) continue
    if (isDevAssetPath(parsed.pathname)) continue

    try {
      const existing = await caches.match(parsed.pathname)
      if (existing !== undefined) continue

      const response = await fetchFn(parsed.pathname)
      if (response.status === 200) {
        await assetsCache.put(parsed.pathname, response)
      }
    } catch {
      // Si se pierde la red a mitad de precarga, el resto sigue sin romper el SW.
    }
  }
}
