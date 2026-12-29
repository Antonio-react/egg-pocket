import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { createCreature } from '../src/game/creature.ts'
import { HATCH_DURATION_MS } from '../src/game/egg.ts'
import { getEggIntroMessages } from '../src/game/eggIntro.ts'
import { getBornMessage } from '../src/game/eggMessage.ts'
import { getHatchIntroMessages } from '../src/game/hatchIntro.ts'
import { test } from './installedApp.ts'
import { button, INTRO_URL, NEW_GAME, openGame, playing } from './savedGame.ts'
import { hatched, NOON, openScreen, SCREENS, SPECIES } from './screens.ts'

const DAY = 24 * 60 * 60 * 1000

// Lo que se adelanta no depende del móvil: basta con uno.
test.beforeEach(({ browserName, viewport }) => {
  test.skip(
    browserName !== 'chromium' || (viewport?.width ?? 0) < 400,
    'Basta con un Android',
  )
})

/** Apunta los dibujos que salen en la pantalla y cuáles no estaban bajados todavía. */
async function watchImages(page: Page) {
  await page.addInitScript(() => {
    const shown = new Set<string>()
    const late = new Set<string>()
    const ready = new Set<string>()
    Object.assign(window, { imageLog: { shown, late, ready } })
    // El navegador avisa de cada archivo cuando termina de bajarlo.
    new PerformanceObserver((list) => {
      for (const { name } of list.getEntries()) ready.add(name)
    }).observe({ type: 'resource', buffered: true })
    new MutationObserver(() => {
      for (const image of document.querySelectorAll('img, svg image')) {
        const src = image.getAttribute('src') ?? image.getAttribute('href')
        if (src === null || src.startsWith('data:')) continue
        const { href } = new URL(src, location.href)
        if (shown.has(href)) continue
        shown.add(href)
        if (!ready.has(href)) late.add(href)
      }
    }).observe(document, {
      attributes: true,
      attributeFilter: ['src', 'href'],
      childList: true,
      subtree: true,
    })
  })
}

async function expectNothingLate(page: Page) {
  const { total, late } = await page.evaluate(() => {
    const { imageLog } = window as unknown as {
      imageLog: { shown: Set<string>; late: Set<string> }
    }
    return {
      total: imageLog.shown.size,
      late: [...imageLog.late].map((url) => url.replace(/^.*\//, '')),
    }
  })
  // Sin dibujos, la prueba no estaría mirando nada.
  expect(total).toBeGreaterThan(0)
  expect(late, 'Hay que adelantarlos en `src/ui/preload.ts`').toEqual([])
}

/** Espera a que se baje lo que se adelanta de fondo: medio segundo sin nada nuevo. */
async function waitForPreload(page: Page) {
  const count = () =>
    page.evaluate(
      () =>
        (window as unknown as { imageLog: { ready: Set<string> } }).imageLog
          .ready.size,
    )
  let previous = -1
  await expect
    .poll(
      async () => {
        const before = previous
        previous = await count()
        return previous === before
      },
      { intervals: [500] },
    )
    .toBe(true)
}

/** Pasa la intro cuando ya se ha bajado lo que viene detrás. */
async function enter(page: Page) {
  const start = button(page, /Toca para empezar/)
  await expect(start).toBeVisible()
  await waitForPreload(page)
  await start.click()
}

for (const screen of SCREENS) {
  // Estas dos no tienen dibujos aparte de los de la intro.
  if (screen.withIntro || screen.seenVersion !== undefined) continue

  test(`${screen.name}: sus dibujos ya están al llegar`, async ({ page }) => {
    await watchImages(page)
    await openScreen(page, {
      ...screen,
      withIntro: true,
      reach: async (page) => {
        await enter(page)
        await screen.reach?.(page)
      },
    })

    await expectNothingLate(page)
  })
}

for (const species of SPECIES) {
  for (const [state, since] of [
    ['recién nacida', NOON],
    ['descuidada', NOON - 2 * DAY],
  ] as const) {
    test(`${species} ${state}: cuidarla no espera a ningún dibujo`, async ({
      page,
    }) => {
      await watchImages(page)
      await page.clock.setFixedTime(NOON)
      const save = playing(hatched(species, since), NOON)
      await openGame(page, save, undefined, INTRO_URL)
      await enter(page)

      // Al acabar de comer ya han salido todos los bocados.
      await button(page, /^Comer/).click()
      await expect(page.locator('[data-layer="eat-berry"]')).toBeVisible()
      await button(page, /^Limpiar/).click({ timeout: 20_000 })
      await expect(page.getByRole('status')).toBeVisible()
      await expectNothingLate(page)

      await page.reload()
      await enter(page)
      await button(page, /^Mimar/).click()
      await expect(page.getByRole('status')).toBeVisible()
      await expectNothingLate(page)
    })
  }
}

/** Pasa los textos de Oak, como un jugador, hasta llegar a la pantalla siguiente. */
async function readAll(page: Page, messages: readonly string[]) {
  await waitForPreload(page)
  for (const message of messages) await button(page, message).click()
}

test('la primera partida, de Oak al huevo, no espera a ningún dibujo', async ({
  page,
}) => {
  await watchImages(page)
  await page.clock.setFixedTime(NOON)
  await openGame(page, { ...NEW_GAME, playerName: 'Ana' }, undefined, INTRO_URL)
  await enter(page)
  await button(page, 'Huevo de Charmander').click()
  await button(page, '¡Te elijo a ti!').click()
  await readAll(page, getEggIntroMessages('Ana', 'charmander'))

  await expect(button(page, /^Dar calor/)).toBeVisible()
  await expectNothingLate(page)
})

test('de la eclosión a la casa no espera a ningún dibujo', async ({ page }) => {
  await watchImages(page)
  await page.clock.setFixedTime(NOON)
  const egg = createCreature('c1', 'charmander', NOON - HATCH_DURATION_MS)
  await openGame(page, playing(egg, NOON), undefined, INTRO_URL)
  await enter(page)
  await button(page, 'Abrir el huevo').click()
  await button(page, getBornMessage('Charmander')).click()
  await readAll(page, getHatchIntroMessages('Ana', 'charmander'))

  await expect(button(page, /^Comer/)).toBeVisible()
  await expectNothingLate(page)
})
