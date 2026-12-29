import { readFileSync } from 'node:fs'
import path from 'node:path'
import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { createCreature } from '../src/game/creature.ts'
import { getEggIntroMessages } from '../src/game/eggIntro.ts'
import { test } from './installedApp.ts'
import {
  button,
  CURRENT_VERSION,
  GAME_URL,
  openGame,
  playing,
} from './savedGame.ts'

const NOW = Date.now()
const WITH_EGG = playing(createCreature('c1', 'squirtle', NOW), NOW)

/** Apunta en la página si sale la actualización, aunque sea un momento. */
async function watchUpdate(page: Page) {
  await page.addInitScript(() => {
    new MutationObserver(() => {
      if (document.body?.textContent.includes('Actualizando EggPocket…')) {
        document.documentElement.dataset.updated = 'true'
      }
    }).observe(document, { childList: true, subtree: true })
  })
}

async function expectUpdate(page: Page, shown: boolean) {
  await expect(page.locator('html[data-updated]')).toHaveCount(shown ? 1 : 0)
}

// La regla no depende del tamaño: basta con un iPhone y un Android.
test.skip(
  ({ viewport }) => (viewport?.width ?? 0) < 400,
  'Ya se prueba en el grande',
)

test('al instalar no sale, ni al poner el nombre', async ({ page }) => {
  await watchUpdate(page)
  await page.goto(GAME_URL)
  await button(page, /Soy Oak/).click()
  await button(page, /huevos muy especiales/).click()
  await page.getByLabel('Tu nombre').fill('Ana')
  await button(page, 'Aceptar').click()
  await button(page, 'Huevo de Squirtle').click()
  await button(page, '¡Te elijo a ti!').click()

  await expect(
    button(page, getEggIntroMessages('Ana', 'squirtle')[0]),
  ).toBeVisible()
  await expectUpdate(page, false)
})

test('sale una sola vez cuando el juego ha cambiado', async ({ page }) => {
  await watchUpdate(page)
  await openGame(page, WITH_EGG, 'anterior')
  await expect(button(page, /^Dar calor/)).toBeVisible()
  await expectUpdate(page, true)

  await page.reload()
  await expect(button(page, /^Dar calor/)).toBeVisible()
  await expectUpdate(page, false)
})

test('con el juego abierto en dos sitios no vuelve a salir', async ({
  page: oldTab,
  context,
}) => {
  // Se abrió antes de publicar la versión nueva y se queda abierto.
  await oldTab.route('**/*.js', (route) => {
    const { pathname } = new URL(route.request().url())
    const code = readFileSync(path.join('dist', pathname), 'utf8')
    return route.fulfill({
      contentType: 'text/javascript',
      body: code.replaceAll(CURRENT_VERSION, 'anterior'),
    })
  })
  await openGame(oldTab, WITH_EGG, 'más antigua')
  await expect(button(oldTab, /^Dar calor/)).toBeVisible()

  const newTab = await context.newPage()
  await watchUpdate(newTab)
  await newTab.goto(GAME_URL)
  await expect(button(newTab, /^Dar calor/)).toBeVisible()
  await expectUpdate(newTab, true)

  await button(oldTab, /^Dar calor/).click()
  await newTab.reload()
  await expect(newTab.getByText('Nacerá en')).toBeVisible()
  await expectUpdate(newTab, false)
})
