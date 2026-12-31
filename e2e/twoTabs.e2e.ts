import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { createCreature, hatchCreature } from '../src/game/creature.ts'
import { HATCH_DURATION_MS } from '../src/game/egg.ts'
import type { SaveData } from '../src/game/types.ts'
import { test } from './installedApp.ts'
import { button, GAME_URL, NEW_GAME, openGame, playing } from './savedGame.ts'

// La regla no depende del tamaño: basta con un iPhone y un Android.
test.skip(
  ({ viewport }) => (viewport?.width ?? 0) < 400,
  'Ya se prueba en el grande',
)

/** Mediodía de verano: despierta y sin que salude Oak. */
const NOW = new Date('2026-06-15T12:00:00+02:00').getTime()

const HOME: SaveData = (() => {
  const egg = createCreature('c1', 'squirtle', NOW - HATCH_DURATION_MS)
  const born = hatchCreature(egg, NOW)
  const needs = { ...born.needs, satiety: 30, hygiene: 30, happiness: 30 }
  return playing({ ...born, level: 12, needs }, NOW)
})()

function readSave(page: Page): Promise<SaveData> {
  return page.evaluate(() =>
    JSON.parse(localStorage.getItem('egg-pocket:save') ?? 'null'),
  )
}

/** Dos pestañas del mismo navegador con esa partida abierta. */
async function openTwoTabs(old: Page, save: SaveData): Promise<Page> {
  await old.clock.setFixedTime(NOW)
  await openGame(old, save)
  const other = await old.context().newPage()
  await other.clock.setFixedTime(NOW)
  await other.goto(GAME_URL)
  return other
}

test('comer en una pestaña y mimar en la otra suma las dos cosas', async ({
  page,
}) => {
  const other = await openTwoTabs(page, HOME)
  await expect(button(page, /^Mimar/)).toBeVisible()

  await button(other, /^Comer/).click()
  await expect
    .poll(async () => (await readSave(other)).creature?.needs.satiety)
    .toBe(60)

  await page.bringToFront()
  await button(page, /^Mimar/).click()
  const slider = page.getByRole('slider')
  await expect(async () => {
    if (await slider.isVisible()) await slider.press('Enter', { timeout: 500 })
    expect((await readSave(page)).creature?.needs).toMatchObject({
      satiety: 60,
      happiness: 54,
    })
  }).toPass({ timeout: 15_000 })
})

test('una pestaña parada en «Elige huevo» pasa a la criatura que ya hay', async ({
  page,
}) => {
  const other = await openTwoTabs(page, { ...NEW_GAME, playerName: 'Ana' })
  await expect(button(page, /Toca un huevo/)).toBeVisible()

  await other.evaluate(
    (save) => localStorage.setItem('egg-pocket:save', save),
    JSON.stringify(HOME),
  )

  await expect(button(page, /^Comer/)).toBeVisible()
  expect((await readSave(page)).creature).toEqual(HOME.creature)
})

test('una pestaña parada en la bienvenida no cambia el nombre ya puesto', async ({
  page,
}) => {
  const other = await openTwoTabs(page, NEW_GAME)
  await expect(button(page, /Soy Oak/)).toBeVisible()

  await other.evaluate(
    (save) => localStorage.setItem('egg-pocket:save', save),
    JSON.stringify({ ...NEW_GAME, playerName: 'Ana' }),
  )

  await expect(button(page, /Toca un huevo/)).toBeVisible()
  expect((await readSave(page)).playerName).toBe('Ana')
})

test('si las dos se abren a la vez, ninguna falla ni pisa a la otra', async ({
  page,
}) => {
  const newer = { ...HOME, creature: { ...HOME.creature, level: 13 } }
  await page.clock.setFixedTime(NOW)
  // La otra guarda justo entre que esta lee la partida y apunta la visita.
  await page.addInitScript((save) => {
    const read = Storage.prototype.getItem
    let reads = 0
    Storage.prototype.getItem = function (key) {
      if (key === 'egg-pocket:save' && document.getElementById('root')) {
        reads += 1
        if (reads === 2) this.setItem(key, save)
      }
      return read.call(this, key)
    }
  }, JSON.stringify(newer))
  await openGame(page, HOME)

  await expect(button(page, /^Comer/)).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
  expect((await readSave(page)).creature?.level).toBe(13)
})

test('aunque no le llegue el aviso, elegir huevo no borra la criatura', async ({
  page,
}) => {
  // Como cuando el móvil congela la pestaña de fondo: no se entera de nada.
  await page.addInitScript(() => {
    for (const event of ['storage', 'visibilitychange', 'pageshow']) {
      window.addEventListener(event, (e) => e.stopImmediatePropagation(), true)
    }
  })
  const other = await openTwoTabs(page, { ...NEW_GAME, playerName: 'Ana' })
  await other.evaluate(
    (save) => localStorage.setItem('egg-pocket:save', save),
    JSON.stringify(HOME),
  )

  await page.bringToFront()
  await button(page, 'Huevo de Charmander').click()
  await button(page, '¡Te elijo a ti!').click()

  // Pasa a la criatura que ya había, y lo guardado no ha cambiado.
  await expect(button(page, /^Comer/)).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
  expect((await readSave(page)).creature).toEqual(HOME.creature)
})

test('si el huevo nace en una pestaña, la otra pasa a la casa', async ({
  page,
}) => {
  const egg = createCreature('c1', 'squirtle', NOW - HATCH_DURATION_MS)
  const other = await openTwoTabs(page, playing(egg, NOW))
  await expect(button(page, /^Comer/)).toHaveCount(0)

  await other.evaluate(
    (save) => localStorage.setItem('egg-pocket:save', save),
    JSON.stringify(HOME),
  )

  await expect(button(page, /^Comer/)).toBeVisible()
  expect((await readSave(page)).creature).toEqual(HOME.creature)
})

for (const [title, saved, expected] of [
  ['el huevo ya ha nacido', HOME, /^Comer/],
  [
    'se ha elegido otro huevo',
    playing(createCreature('c2', 'bulbasaur', NOW), NOW),
    /^Dar calor/,
  ],
] as const) {
  test(`si Oak está dando el huevo y en la otra ${title}, pasa al juego`, async ({
    page,
  }) => {
    const other = await openTwoTabs(page, { ...NEW_GAME, playerName: 'Ana' })
    await button(page, 'Huevo de Squirtle').click()
    await button(page, '¡Te elijo a ti!').click()
    await expect(button(page, /¡Buena elección, Ana!/)).toBeVisible()

    await other.evaluate(
      (save) => localStorage.setItem('egg-pocket:save', save),
      JSON.stringify(saved),
    )

    await expect(button(page, /¡Buena elección, Ana!/)).toHaveCount(0)
    await expect(button(page, expected)).toBeVisible()
    expect((await readSave(page)).creature).toEqual(saved.creature)
  })
}

test('si en la otra se guarda algo que esta no entiende, pide recargar y no lo toca', async ({
  page,
}) => {
  const other = await openTwoTabs(page, HOME)
  await expect(button(page, /^Comer/)).toBeVisible()
  const unknown = { ...HOME, creature: { ...HOME.creature, speciesId: 'mew' } }

  await other.evaluate(
    (save) => localStorage.setItem('egg-pocket:save', save),
    JSON.stringify(unknown),
  )

  await expect(page.getByRole('alert')).toContainText('Recarga la página')
  expect(await readSave(page)).toEqual(unknown)
})

test('si el huevo está naciendo y en la otra se ha elegido otro, enseña el otro', async ({
  page,
}) => {
  const ready = createCreature('c1', 'squirtle', NOW - HATCH_DURATION_MS)
  const chosen = createCreature('c2', 'bulbasaur', NOW)
  const other = await openTwoTabs(page, playing(ready, NOW))
  await button(page, 'Abrir el huevo').click()
  await expect(button(page, /ha salido del cascarón/)).toBeVisible()

  await other.evaluate(
    (save) => localStorage.setItem('egg-pocket:save', save),
    JSON.stringify(playing(chosen, NOW)),
  )

  await expect(button(page, /ha salido del cascarón/)).toHaveCount(0)
  await button(page, /^Dar calor/).click()
  await expect
    .poll(async () => (await readSave(page)).creature?.egg?.lastWarmedAt)
    .toBe(NOW)
})
