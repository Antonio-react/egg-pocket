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

/** Archivos sueltos de `public/`: el manifest y los iconos. */
const ROOT_FILE_PATTERN = /^\/[^/]+\.[a-z0-9]+$/i

/** El código y los estilos que enlaza `index.html`. */
const PAGE_ASSET_PATTERN = /(?:src|href)="(\/assets\/[^"]+\.(?:js|css))"/g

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
  // Solo los archivos del juego: los datos de un servidor nunca se guardan.
  return (
    request.mode === 'navigate' ||
    url.pathname.startsWith('/assets/') ||
    ROOT_FILE_PATTERN.test(url.pathname)
  )
}

/** Comprueba en tiempo de ejecución si un mensaje entrante es `CACHE_URLS`. */
export function isCacheUrlsMessage(data: unknown): data is CacheUrlsMessage {
  if (typeof data !== 'object' || data === null) return false
  if (!('type' in data) || data.type !== 'CACHE_URLS') return false
  if (!('urls' in data) || !Array.isArray(data.urls)) return false
  return data.urls.every((item) => typeof item === 'string')
}

/**
 * Ningún archivo de `/assets/` es una página web: si llega una, es que el servidor
 * no tiene ese archivo y ha contestado con la principal. Guardarla dejaría el juego
 * sin abrir hasta la siguiente versión.
 */
function isAssetResponse(response: Response): boolean {
  const type = response.headers.get('Content-Type') ?? ''
  return response.status === 200 && !type.startsWith('text/html')
}

/** Pide un `/assets/*`. Si el navegador tenía guardada una página web en su lugar, lo vuelve a pedir. */
async function fetchAsset(
  fetchFn: FetchFn,
  input: string | Request,
  init?: RequestInit,
): Promise<Response> {
  const response = await fetchFn(input, init)
  if (response.status !== 200 || isAssetResponse(response)) return response
  return fetchFn(input, { ...init, cache: 'reload' })
}

/** Guarda una copia. Si el móvil no tiene sitio, se sigue jugando, pero sin ella. */
async function keepCopy(
  cache: Cache,
  key: string,
  response: Response,
): Promise<void> {
  try {
    await cache.put(key, response)
  } catch {
    // La respuesta ya ha llegado: que no se pueda guardar no impide usarla.
  }
}

/** Corta `task` si tarda más de `timeoutMs`. */
async function withTimeout(
  task: (signal: AbortSignal) => Promise<Response>,
  timeoutMs: number,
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
    return await Promise.race([task(controller.signal), timeoutPromise])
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

    const response = isHashedAsset
      ? await fetchAsset(fetchFn, url)
      : await fetchFn(url, { cache: 'no-cache' })
    if (!response.ok || (isHashedAsset && !isAssetResponse(response))) {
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

/**
 * Guarda el código y los estilos que pide una página recién bajada y que aún no
 * están. Falla si falta alguno: con esa página, el juego se quedaría sin abrir.
 */
async function cachePageAssets(
  html: string,
  caches: CacheStorage,
  fetchFn: FetchFn,
  signal: AbortSignal,
): Promise<void> {
  const assetsCache = await caches.open(ASSETS_CACHE_NAME)
  const urls = [...html.matchAll(PAGE_ASSET_PATTERN)].map((match) => match[1])

  await Promise.all(
    urls.map(async (url) => {
      if ((await caches.match(url)) !== undefined) return
      const response = await fetchAsset(fetchFn, url, { signal })
      if (!isAssetResponse(response)) throw new Error(`No se pudo bajar ${url}`)
      await keepCopy(assetsCache, url, response)
    }),
  )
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
    // La página nueva solo vale con su código: si no llega a tiempo, se abre la copia.
    return await withTimeout(async (signal) => {
      const response = await fetchFn(request.url, { cache: 'no-cache', signal })
      if (!response.ok) return cached
      const html = await response.clone().text()
      await cachePageAssets(html, caches, fetchFn, signal)
      return response
    }, timeoutMs)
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

  const response = await fetchAsset(fetchFn, request)
  if (isAssetResponse(response)) {
    const assetsCache = await caches.open(ASSETS_CACHE_NAME)
    await keepCopy(assetsCache, pathname, response.clone())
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
      await keepCopy(assetsCache, pathname, response.clone())
    }
    return response
  }

  const timeoutMs = config.networkTimeoutMs ?? NETWORK_TIMEOUT_MS
  try {
    const response = await withTimeout(
      (signal) => fetchFn(request.url, { cache: 'no-cache', signal }),
      timeoutMs,
    )
    if (response.status === 200) {
      if (!config.shellUrls.includes(pathname)) {
        const assetsCache = await caches.open(ASSETS_CACHE_NAME)
        await keepCopy(assetsCache, pathname, response.clone())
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

      const response = await fetchAsset(fetchFn, parsed.pathname)
      if (isAssetResponse(response)) {
        await assetsCache.put(parsed.pathname, response)
      }
    } catch {
      // Si se pierde la red a mitad de precarga, el resto sigue sin romper el SW.
    }
  }
}
