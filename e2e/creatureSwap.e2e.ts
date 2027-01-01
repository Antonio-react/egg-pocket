import { expect } from '@playwright/test'
import { test } from './installedApp.ts'
import { button, openGame, playing } from './savedGame.ts'
import {
  charmeleon,
  hatched,
  ivysaur,
  NOON,
  SPECIES,
  wartortle,
} from './screens.ts'

// Un dibujo recién puesto tarda unos fotogramas en pintarse aunque ya esté bajado.
// Al empezar un cuidado o cambiar de postura, el anterior tiene que seguir ahí
// mientras tanto: si no, la criatura desaparece un instante.
const MIN_FRAMES = 3

const CREATURES = [
  ...SPECIES.map((species) => ({
    name: species,
    creature: hatched(species, NOON),
  })),
  { name: 'ivysaur', creature: ivysaur(NOON) },
  { name: 'charmeleon', creature: charmeleon(NOON) },
  { name: 'wartortle', creature: wartortle(NOON) },
]

const CARES = [
  { action: 'Comer', waitMs: 5600 },
  { action: 'Limpiar', waitMs: 1000 },
  { action: 'Mimar', waitMs: 1000 },
]

test.beforeEach(({ browserName, viewport }) => {
  test.skip(
    browserName !== 'chromium' || (viewport?.width ?? 0) < 400,
    'No depende del móvil: basta con un Android',
  )
})

for (const { name, creature } of CREATURES) {
  for (const { action, waitMs } of CARES) {
    test(`${name} no desaparece al ${action.toLowerCase()}`, async ({
      page,
    }) => {
      const needs = {
        ...creature.needs,
        satiety: 50,
        hygiene: 15,
        happiness: 60,
      }
      await page.clock.setFixedTime(NOON)
      await openGame(page, playing({ ...creature, needs }, NOON))
      await expect(button(page, new RegExp(`^${action}`))).toBeVisible()
      await page.evaluate((minFrames) => {
        const seenAt = new WeakMap<Element, number>()
        const gaps: string[] = []
        let frame = 0
        const look = () => {
          frame += 1
          const images = [
            ...document.querySelectorAll(
              '[data-pose] img, [data-eat-pose] img:not([data-layer="eat-berry"])',
            ),
          ]
          for (const image of images) {
            if (!seenAt.has(image)) seenAt.set(image, frame)
          }
          const painted = images.some(
            (image) => frame - (seenAt.get(image) ?? frame) >= minFrames,
          )
          if (frame > minFrames && !painted) {
            gaps.push(
              document.querySelector<HTMLElement>('[data-phase]')?.dataset
                .phase ?? 'casa',
            )
          }
          requestAnimationFrame(look)
        }
        look()
        Object.assign(window, { creatureGaps: gaps })
      }, MIN_FRAMES)
      await page.waitForTimeout(200)
      await button(page, new RegExp(`^${action}`)).click()
      await page.waitForTimeout(waitMs)
      const gaps = await page.evaluate(
        () => (window as unknown as { creatureGaps: string[] }).creatureGaps,
      )
      expect([...new Set(gaps)], 'Falta `SmoothSwap` en ese cambio').toEqual([])
    })
  }
}
