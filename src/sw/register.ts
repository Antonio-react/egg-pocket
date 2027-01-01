const syncedUrls = new Set<string>()

export interface RegisterServiceWorkerOptions {
  /** Por defecto `import.meta.env.PROD`; configurable en tests. */
  isProd?: boolean
  /** Devuelve las URLs ya precargadas para enviarlas en cuanto el SW esté listo. */
  getPreloadedUrls?: () => readonly string[]
}

function getServiceWorkerContainer(): ServiceWorkerContainer | null {
  if (typeof navigator === 'undefined') return null
  return 'serviceWorker' in navigator ? navigator.serviceWorker : null
}

function postCacheUrls(
  target: Pick<ServiceWorker, 'postMessage'>,
  urls: readonly string[],
): void {
  const pending = urls.filter((url) => !syncedUrls.has(url))
  if (pending.length === 0) return

  for (const url of pending) syncedUrls.add(url)
  target.postMessage({ type: 'CACHE_URLS', urls: pending })
}

/**
 * Envía al service worker las URLs precargadas que todavía no se le habían pasado,
 * evitando la carrera de la primera visita antes de `clients.claim()`.
 */
export function syncPreloadedAssets(urls: readonly string[]): void {
  if (urls.length === 0) return
  const sw = getServiceWorkerContainer()
  if (sw === null) return

  if (sw.controller !== null) {
    postCacheUrls(sw.controller, urls)
    return
  }

  void sw.ready.then(
    (registration) => {
      if (registration.active !== null) {
        postCacheUrls(registration.active, urls)
      }
    },
    () => undefined,
  )
}

/**
 * Registra el service worker solo en producción. No recarga al cambiar de
 * controlador ni consulta actualizaciones en segundo plano: la versión nueva
 * entra al cerrar y volver a abrir el juego.
 */
export function registerServiceWorker(
  options: RegisterServiceWorkerOptions = {},
): void {
  const isProd = options.isProd ?? import.meta.env.PROD
  if (!isProd) return

  const sw = getServiceWorkerContainer()
  if (sw === null) return

  void sw.register('/sw.js', { updateViaCache: 'none' }).catch(() => undefined)

  if (options.getPreloadedUrls === undefined) return
  const getPreloadedUrls = options.getPreloadedUrls
  void sw.ready.then(
    (registration) => {
      if (registration.active !== null) {
        postCacheUrls(registration.active, getPreloadedUrls())
      }
    },
    () => undefined,
  )
}
