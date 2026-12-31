import {
  activateCaches,
  cacheRuntimeUrls,
  handleFetchRequest,
  installShell,
  isCacheUrlsMessage,
  shouldHandleRequest,
} from './strategy.ts'
import type { ServiceWorkerConfig } from './strategy.ts'

// Interfaces mínimas para no añadir `lib: ["WebWorker"]` a todo `src/`.
interface SwExtendableEvent extends Event {
  waitUntil(promise: Promise<unknown>): void
}

interface SwFetchEvent extends SwExtendableEvent {
  readonly request: Request
  respondWith(response: Promise<Response> | Response): void
}

interface SwMessageEvent extends SwExtendableEvent {
  readonly data: unknown
}

interface SwClients {
  claim(): Promise<void>
}

interface SwGlobalScope {
  readonly caches: CacheStorage
  readonly clients: SwClients
  readonly location: { readonly origin: string }
  skipWaiting(): Promise<void>
  addEventListener(
    type: 'install' | 'activate',
    listener: (event: SwExtendableEvent) => void,
  ): void
  addEventListener(type: 'fetch', listener: (event: SwFetchEvent) => void): void
  addEventListener(
    type: 'message',
    listener: (event: SwMessageEvent) => void,
  ): void
}

const sw = globalThis as unknown as SwGlobalScope

const CONFIG: ServiceWorkerConfig = {
  version: __SW_SHELL_VERSION__,
  shellUrls: __SW_SHELL_URLS__,
  validAssetUrls: __SW_VALID_ASSET_URLS__,
}

sw.addEventListener('install', (event) => {
  event.waitUntil(
    installShell(sw.caches, fetch, CONFIG).then(() => sw.skipWaiting()),
  )
})

sw.addEventListener('activate', (event) => {
  event.waitUntil(
    activateCaches(sw.caches, CONFIG).then(() => sw.clients.claim()),
  )
})

sw.addEventListener('fetch', (event) => {
  if (!shouldHandleRequest(event.request, sw.location.origin)) return
  event.respondWith(
    handleFetchRequest(
      event.request,
      sw.caches,
      fetch,
      CONFIG,
      sw.location.origin,
    ),
  )
})

sw.addEventListener('message', (event) => {
  if (!isCacheUrlsMessage(event.data)) return
  event.waitUntil(
    cacheRuntimeUrls(event.data.urls, sw.caches, fetch, sw.location.origin),
  )
})
