import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { ENERGY_RECHARGE_MS } from '../src/game/energy.ts'
import { test } from './installedApp.ts'
import { button, openGame, playing } from './savedGame.ts'
import { hatched, NOON } from './screens.ts'

const NIGHT = NOON + 11 * 60 * 60 * 1000

// La regla no depende del tamaño: basta con un iPhone y un Android.
test.skip(
  ({ viewport }) => (viewport?.width ?? 0) < 400,
  'Ya se prueba en el grande',
)

/**
 * Abre la casa con la criatura agotada, 1 segundo antes de recuperar energía, y pasa
 * ese segundo sin que la pantalla se entere: lo siguiente que se toque la pilla antigua.
 */
async function openJustBeforeRecharge(page: Page, rechargeAt: number) {
  const creature = {
    ...hatched('squirtle', rechargeAt - ENERGY_RECHARGE_MS),
    energy: { current: 0, updatedAt: rechargeAt - ENERGY_RECHARGE_MS },
  }
  const openedAt = rechargeAt - 1000
  await page.clock.install({ time: openedAt - 60_000 })
  await page.clock.pauseAt(openedAt)
  await openGame(page, playing(creature, openedAt))
  await expect(button(page, 'Despertar a Squirtle')).toBeVisible()
  await page.clock.setSystemTime(rechargeAt)
}

test('si recupera energía justo al pulsar un cuidado, empieza sin esperar', async ({
  page,
}) => {
  await openJustBeforeRecharge(page, NOON)
  await button(page, /^Comer/).click()

  await expect(page.locator('[data-layer="eat-berry"]')).toBeVisible()
})

test('si recupera energía justo al tocarla de noche, se queda despierta', async ({
  page,
}) => {
  await openJustBeforeRecharge(page, NIGHT)
  await button(page, 'Despertar a Squirtle').click()
  await page.clock.runFor(5000)

  await expect(button(page, 'Tocar a Squirtle')).toBeVisible()
})
