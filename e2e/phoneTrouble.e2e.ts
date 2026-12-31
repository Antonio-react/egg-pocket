import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { createCreature, hatchCreature } from '../src/game/creature.ts'
import { HATCH_DURATION_MS } from '../src/game/egg.ts'
import type { Creature } from '../src/game/types.ts'
import { test } from './installedApp.ts'
import { button, GAME_URL, openGame, playing } from './savedGame.ts'

// Las reglas no dependen del tamaño: basta con un iPhone y un Android.
test.skip(
  ({ viewport }) => (viewport?.width ?? 0) < 400,
  'Ya se prueba en el grande',
)

const HOUR = 60 * 60 * 1000
const NOW = new Date('2026-06-15T12:00:00+02:00').getTime()
const AHEAD = NOW + 26 * HOUR

/** Criatura con todo a 50, recién mimada en `time`. */
function pettedAt(time: number): Creature {
  const egg = createCreature('c1', 'squirtle', time - HATCH_DURATION_MS)
  const born = hatchCreature(egg, time)
  const needs = { satiety: 50, hygiene: 50, happiness: 50, lastPettedAt: time }
  return { ...born, needs: { ...born.needs, ...needs } }
}

function listenErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  return errors
}

test('al corregir la hora del móvil, mimar no espera más de 30 minutos', async ({
  page,
}) => {
  await page.clock.setFixedTime(NOW)
  await openGame(page, playing(pettedAt(AHEAD), AHEAD))

  await expect(button(page, /^Mimar/)).toHaveAccessibleName(/\b30 min/)
})

test('al corregir la hora del móvil, el huevo no tarda más de una hora', async ({
  page,
}) => {
  await page.clock.setFixedTime(NOW)
  await openGame(page, playing(createCreature('c1', 'squirtle', AHEAD), AHEAD))

  await expect(page.getByText('Nacerá en 60:00')).toBeVisible()
})

test('si la hora se corrige con el juego abierto, también se arregla', async ({
  page,
}) => {
  await page.clock.setFixedTime(AHEAD)
  await openGame(page, playing(pettedAt(AHEAD), AHEAD))
  await expect(button(page, /^Mimar/)).toHaveAccessibleName(/\b30 min/)

  await page.clock.setFixedTime(NOW + 1)

  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem('egg-pocket:save') ?? 'null').creature
            .needs.lastPettedAt,
      ),
    )
    .toBe(NOW + 1)
  await expect(button(page, /^Mimar/)).toHaveAccessibleName(/\b30 min/)
})

test('si el navegador no deja guardar, lo explica en lugar de quedarse vacío', async ({
  page,
}) => {
  const errors = listenErrors(page)
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Bloqueado', 'SecurityError')
      },
    })
  })
  await page.goto(GAME_URL)

  await expect(page.getByRole('alert')).toContainText('no deja guardar')
  expect(errors).toEqual([])
})

test('el traductor del navegador no toca los textos del juego', async ({
  page,
}) => {
  const errors = listenErrors(page)
  await page.clock.setFixedTime(NOW)
  await openGame(page, playing(pettedAt(NOW - HOUR), NOW))
  await expect(button(page, /^Comer/)).toBeVisible()

  // Lo que hace un traductor: cambia cada texto por otro, menos lo que lleva translate="no".
  const translated = await page.evaluate(() => {
    const root = document.getElementById('root')
    if (root === null) return -1
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    const texts: Text[] = []
    while (walker.nextNode()) texts.push(walker.currentNode as Text)
    const allowed = texts.filter(
      (text) => text.parentElement?.closest('[translate="no"]') === null,
    )
    for (const text of allowed) {
      const font = document.createElement('font')
      font.textContent = `EN ${text.data}`
      text.replaceWith(font)
    }
    return allowed.length
  })
  expect(translated).toBe(0)

  await button(page, /^Comer/).click()
  await expect(button(page, /^Limpiar/)).toBeVisible()
  expect(errors).toEqual([])
})
