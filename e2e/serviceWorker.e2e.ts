import { existsSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo, Socket } from 'node:net'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { getShellCacheName } from '../src/sw/strategy.ts'
import { createCreature } from '../src/game/creature.ts'
import { button, CURRENT_VERSION, playing } from './savedGame.ts'
import { hatched, NOON } from './screens.ts'

const DIST_DIR = path.resolve('dist')
const V2_VERSION = 'deployv20000'

const CONTENT_TYPES: Readonly<Record<string, string>> = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.m4a': 'audio/mp4',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}

/** Qué contesta el servidor al pedir el código de la versión nueva. */
type NewEntryReply = 'code' | 'page' | 'nothing'

interface DeployServer {
  url: string
  /** Deja de contestar, como en modo avión. Vale para Chromium y para WebKit. */
  goOffline: () => void
  goOnline: () => void
  setNewEntryReply: (reply: NewEntryReply) => void
  setDelayMs: (ms: number) => void
  activateV2: () => { oldEntryPath: string; newEntryPath: string }
  close: () => Promise<void>
}

async function startDistServer(): Promise<DeployServer> {
  const originalHtml = readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8')
  const originalSw = readFileSync(path.join(DIST_DIR, 'sw.js'), 'utf8')
  const entryMatch = originalHtml.match(/src="(\/assets\/index-[^"]+\.js)"/)
  if (entryMatch === null) {
    throw new Error('No se encontró el script principal en dist/index.html')
  }
  const oldEntryPath = entryMatch[1]
  const newEntryPath = '/assets/index-deployv2.js'
  const oldEntryCode = readFileSync(path.join(DIST_DIR, oldEntryPath), 'utf8')
  const v2EntryCode = oldEntryCode.replaceAll(CURRENT_VERSION, V2_VERSION)
  const v2Html = originalHtml.replaceAll(oldEntryPath, newEntryPath)
  const v2Sw = originalSw
    .replaceAll(CURRENT_VERSION, V2_VERSION)
    .replaceAll(oldEntryPath, newEntryPath)

  let htmlDelayMs = 0
  let v2Active = false
  let isOffline = false
  let newEntryReply: NewEntryReply = 'code'
  const sockets = new Set<Socket>()
  const cutConnections = () => {
    for (const socket of sockets) socket.destroy()
  }

  const server = createServer((req, res) => {
    if (isOffline) {
      req.socket.destroy()
      return
    }
    const pathname = new URL(req.url ?? '/', 'http://127.0.0.1').pathname

    if (pathname === '/' || pathname === '/index.html') {
      const send = () => {
        if (res.writableEnded || res.destroyed) return
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-cache',
        })
        res.end(v2Active ? v2Html : originalHtml)
      }
      if (htmlDelayMs > 0) {
        const timer = setTimeout(send, htmlDelayMs)
        req.on('close', () => clearTimeout(timer))
      } else {
        send()
      }
      return
    }

    if (pathname === '/sw.js') {
      res.writeHead(200, {
        'Content-Type': 'text/javascript; charset=utf-8',
        'Cache-Control': 'no-cache',
      })
      res.end(v2Active ? v2Sw : originalSw)
      return
    }

    if (v2Active && pathname === oldEntryPath) {
      res.writeHead(404)
      res.end('Not Found')
      return
    }

    if (v2Active && pathname === newEntryPath) {
      if (newEntryReply === 'nothing') return
      if (newEntryReply === 'page') {
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, max-age=31556952, immutable',
        })
        res.end(v2Html)
        return
      }
      res.writeHead(200, {
        'Content-Type': 'text/javascript; charset=utf-8',
        'Cache-Control': 'public, max-age=31556952, immutable',
      })
      res.end(v2EntryCode)
      return
    }

    const filePath = path.join(DIST_DIR, pathname)
    if (!existsSync(filePath)) {
      res.writeHead(404)
      res.end('Not Found')
      return
    }

    const ext = path.extname(filePath)
    res.writeHead(200, {
      'Content-Type': CONTENT_TYPES[ext] ?? 'application/octet-stream',
    })
    res.end(readFileSync(filePath))
  })

  server.on('connection', (socket) => {
    sockets.add(socket)
    socket.on('close', () => sockets.delete(socket))
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as AddressInfo

  return {
    url: `http://localhost:${port}`,
    goOffline: () => {
      isOffline = true
      cutConnections()
    },
    goOnline: () => {
      isOffline = false
    },
    setNewEntryReply: (reply) => {
      newEntryReply = reply
    },
    setDelayMs: (ms) => {
      htmlDelayMs = ms
    },
    activateV2: () => {
      v2Active = true
      return { oldEntryPath, newEntryPath }
    },
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()))
        cutConnections()
      }),
  }
}

async function seedSave(
  page: Page,
  save: unknown,
  seenVersion = CURRENT_VERSION,
) {
  await page.addInitScript(
    ([serializedSave, version]) => {
      if (localStorage.getItem('egg-pocket:save') !== null) return
      localStorage.setItem('egg-pocket:save', serializedSave)
      localStorage.setItem('egg-pocket:version', version)
    },
    [JSON.stringify(save), seenVersion],
  )
}

async function waitForActiveController(page: Page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await expect
    .poll(() =>
      page.evaluate(() => navigator.serviceWorker.controller !== null),
    )
    .toBe(true)
}

async function listCachedPaths(page: Page): Promise<Record<string, string[]>> {
  return page.evaluate(async () => {
    const result: Record<string, string[]> = {}
    for (const name of await caches.keys()) {
      const cache = await caches.open(name)
      const keys = await cache.keys()
      result[name] = keys.map((request) => new URL(request.url).pathname).sort()
    }
    return result
  })
}

/** Espera a que acabe de guardarse todo lo adelantado, y entonces corta la conexión. */
async function goOfflineWhenCached(page: Page) {
  let previous = 0
  await expect
    .poll(
      async () => {
        const count = Object.values(await listCachedPaths(page)).flat().length
        const isDone = count === previous
        previous = count
        return isDone
      },
      { intervals: [700] },
    )
    .toBe(true)
  server!.goOffline()
}

async function expectAllImagesLoaded(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const imgs = [...document.querySelectorAll('img')]
        if (imgs.length === 0) return false
        return imgs.every((img) => img.complete && img.naturalWidth > 0)
      }),
    )
    .toBe(true)
}

test.skip(
  ({ viewport }) => (viewport?.width ?? 0) < 400,
  'Basta con un iPhone y un Android',
)

let server: DeployServer | undefined

test.beforeEach(async () => {
  server = await startDistServer()
})

test.afterEach(async () => {
  await server?.close()
  server = undefined
})

test('PWA-05: cachea solo lo necesario y arranca en frío sin conexión con criatura nacida', async ({
  page,
}) => {
  const save = playing(hatched('charmander', NOON), NOON)
  await page.clock.setFixedTime(NOON)
  await seedSave(page, save)
  await page.goto(server!.url)
  await waitForActiveController(page)

  // Esperamos a que se precarguen y sincronicen los sprites de charmander.
  await expect
    .poll(async () => {
      const cached = Object.values(await listCachedPaths(page)).flat()
      return (
        cached.includes('/') &&
        cached.some((p) => p.includes('/charmander-normal-')) &&
        cached.some((p) => p.endsWith('.woff2'))
      )
    })
    .toBe(true)

  const cachedPaths = Object.values(await listCachedPaths(page)).flat()
  expect(cachedPaths.some((p) => p.includes('bulbasaur'))).toBe(false)
  expect(cachedPaths.some((p) => p.includes('squirtle'))).toBe(false)
  expect(cachedPaths.some((p) => p.includes('Gallery-'))).toBe(false)
  expect(cachedPaths.some((p) => p.includes('TestPage-'))).toBe(false)
  expect(cachedPaths.some((p) => p.endsWith('.m4a'))).toBe(false)

  await goOfflineWhenCached(page)
  await page.reload()

  await button(page, /Toca para empezar/).click()
  await expect(button(page, /^Comer/)).toBeVisible()
  await expectAllImagesLoaded(page)

  const beforeEat = await page.evaluate(() =>
    localStorage.getItem('egg-pocket:save'),
  )
  expect(beforeEat).toContain('"speciesId":"charmander"')

  await button(page, /^Comer/).click()
  await expect(page.locator('[data-layer="eat-berry"]')).toBeVisible()
  await expect(button(page, /^Limpiar/)).toBeVisible({ timeout: 20_000 })

  const afterEat = await page.evaluate(() =>
    localStorage.getItem('egg-pocket:save'),
  )
  expect(afterEat).not.toBe(beforeEat)
})

test('arranca en frío sin conexión con un huevo y permite dar calor', async ({
  page,
}) => {
  const save = playing(createCreature('c1', 'squirtle', NOON), NOON)
  await page.clock.setFixedTime(NOON)
  await seedSave(page, save)
  await page.goto(server!.url)
  await waitForActiveController(page)

  await expect
    .poll(async () => {
      const cached = Object.values(await listCachedPaths(page)).flat()
      return (
        cached.some((p) => p.includes('/egg-squirtle-')) &&
        cached.some((p) => p.includes('/campfire-unlit-'))
      )
    })
    .toBe(true)

  await goOfflineWhenCached(page)
  await page.reload()

  await button(page, /Toca para empezar/).click()
  await expect(button(page, /^Dar calor/)).toBeVisible()
  await expectAllImagesLoaded(page)

  await button(page, /^Dar calor/).click()
  await expect
    .poll(() =>
      page.evaluate(() => {
        const raw = localStorage.getItem('egg-pocket:save') ?? ''
        return raw.includes('"lastWarmedAt":null')
      }),
    )
    .toBe(false)
})

test('con mala cobertura abre la copia guardada sin quedarse esperando', async ({
  page,
}) => {
  const save = playing(hatched('charmander', NOON), NOON)
  await page.clock.setFixedTime(NOON)
  await seedSave(page, save)
  await page.goto(server!.url)
  await waitForActiveController(page)

  server!.setDelayMs(8_000)
  const startedAt = Date.now()
  await page.reload()
  await expect(button(page, /Toca para empezar/)).toBeVisible()
  const elapsedMs = Date.now() - startedAt

  expect(elapsedMs).toBeLessThan(6_000)
  await button(page, /Toca para empezar/).click()
  await expect(button(page, /^Comer/)).toBeVisible()
})

test('deploy v2: no actualiza en segundo plano, muestra actualización al reabrir y funciona offline', async ({
  page,
}) => {
  const notFoundUrls: string[] = []
  page.on('response', (response) => {
    if (response.status() === 404) notFoundUrls.push(response.url())
  })

  const save = playing(hatched('charmander', NOON), NOON)
  await page.clock.setFixedTime(NOON)
  await seedSave(page, save, CURRENT_VERSION)
  await page.goto(server!.url)
  await waitForActiveController(page)
  await button(page, /Toca para empezar/).click()
  await expect(button(page, /^Comer/)).toBeVisible()

  const { oldEntryPath, newEntryPath } = server!.activateV2()

  // Mientras la pestaña v1 sigue abierta no se recarga ni sale la pantalla de actualización.
  await page.waitForTimeout(1_000)
  await expect(page.getByText('Actualizando EggPocket…')).toHaveCount(0)
  await expect(button(page, /^Comer/)).toBeVisible()

  // Al cerrar y volver a abrir (recargar) entra v2 con la pantalla de actualización (#119).
  await page.reload()
  await button(page, /Toca para empezar/).click()
  await expect(page.getByText('Actualizando EggPocket…')).toBeVisible()
  await expect(button(page, /^Comer/)).toBeVisible()
  expect(notFoundUrls).toEqual([])

  // El SW v2 limpia el shell antiguo y conserva solo el entry vigente.
  await expect
    .poll(async () => {
      const cachesByName = await listCachedPaths(page)
      const shellKeys = Object.keys(cachesByName).filter((name) =>
        name.startsWith('egg-pocket-shell-'),
      )
      const allPaths = Object.values(cachesByName).flat()
      return (
        shellKeys.length === 1 &&
        shellKeys[0].startsWith(getShellCacheName(V2_VERSION)) &&
        allPaths.includes(newEntryPath) &&
        !allPaths.includes(oldEntryPath)
      )
    })
    .toBe(true)

  // Ahora v2 también arranca en frío offline sin repetir el aviso de actualización.
  await goOfflineWhenCached(page)
  await page.reload()
  await button(page, /Toca para empezar/).click()
  await expect(button(page, /^Comer/)).toBeVisible()
  await expect(page.getByText('Actualizando EggPocket…')).toHaveCount(0)
  await expectAllImagesLoaded(page)
  expect(notFoundUrls).toEqual([])
})

for (const [reply, title] of [
  ['nothing', 'el código de la versión nueva no llega'],
  ['page', 'el servidor contesta con la página en vez del código nuevo'],
] as const) {
  test(`si ${title}, abre la copia y después entra la nueva`, async ({
    page,
  }) => {
    const save = playing(hatched('charmander', NOON), NOON)
    await page.clock.setFixedTime(NOON)
    await seedSave(page, save)
    await page.goto(server!.url)
    await waitForActiveController(page)
    const loadedEntry = () =>
      page.evaluate(() =>
        document.querySelector('script[src]')?.getAttribute('src'),
      )

    const { oldEntryPath, newEntryPath } = server!.activateV2()
    server!.setNewEntryReply(reply)
    await page.reload()
    await expect(button(page, /Toca para empezar/)).toBeVisible()
    expect(await loadedEntry()).toBe(oldEntryPath)

    server!.setNewEntryReply('code')
    await page.reload()
    await expect(button(page, /Toca para empezar/)).toBeVisible()
    expect(await loadedEntry()).toBe(newEntryPath)
  })
}

test('al volver la conexión entra la versión nueva y se conserva lo jugado sin ella', async ({
  page,
}) => {
  const save = playing(hatched('squirtle', NOON), NOON)
  await page.clock.setFixedTime(NOON)
  await seedSave(page, save)
  await page.goto(server!.url)
  await waitForActiveController(page)
  const savedCreature = () =>
    page.evaluate(() => {
      const raw = localStorage.getItem('egg-pocket:save') ?? '{}'
      return JSON.stringify(JSON.parse(raw).creature)
    })

  const before = await savedCreature()
  await goOfflineWhenCached(page)
  await page.reload()
  await button(page, /Toca para empezar/).click()
  await button(page, /^Comer/).click()
  await expect.poll(savedCreature).not.toBe(before)
  const played = await savedCreature()

  server!.activateV2()
  server!.goOnline()
  await page.reload()
  await button(page, /Toca para empezar/).click()
  await expect(page.getByText('Actualizando EggPocket…')).toBeVisible()
  await expect(button(page, /^Comer/)).toBeVisible()
  expect(await savedCreature()).toBe(played)
})
