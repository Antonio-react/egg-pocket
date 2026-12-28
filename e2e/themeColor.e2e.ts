import { readdirSync } from 'node:fs'
import { expect } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { createCreature, hatchCreature } from '../src/game/creature.ts'
import { HATCH_DURATION_MS } from '../src/game/egg.ts'
import { getEggIntroMessages } from '../src/game/eggIntro.ts'
import { getBornMessage } from '../src/game/eggMessage.ts'
import { getHatchIntroMessages } from '../src/game/hatchIntro.ts'
import type {
  Creature,
  SaveData,
  SpeciesId,
  TimeOfDay,
} from '../src/game/types.ts'
import { GREETING_AFTER_MS } from '../src/game/visit.ts'
import { test } from './installedApp.ts'
import { button, NEW_GAME, openGame, playing } from './savedGame.ts'

/** Diferencia de color que a simple vista no se nota, de 255. */
const MAX_COLOR_GAP = 6

const SPECIES: SpeciesId[] = ['bulbasaur', 'charmander', 'squirtle']

/** El mismo día a tres horas, para que la prueba no dependa de cuándo se pase. */
const MOMENTS: Record<TimeOfDay, { name: string; now: number }> = {
  day: { name: 'de día', now: Date.parse('2026-12-18T12:00+01:00') },
  afternoon: { name: 'de tarde', now: Date.parse('2026-12-18T17:00+01:00') },
  night: { name: 'de noche', now: Date.parse('2026-12-18T23:00+01:00') },
}
const NOON = MOMENTS.day.now

function hatched(species: SpeciesId, now: number): Creature {
  const readyToHatch = createCreature('c1', species, now - HATCH_DURATION_MS)
  return hatchCreature(readyToHatch, now)
}

interface ScreenCase {
  /** Archivo de `src/ui/screens/`. */
  file: string
  name: string
  save: SaveData
  /** Hora a la que se abre el juego. */
  now?: number
  seenVersion?: string
  /** Lo que solo se ve en esta pantalla, para no comprobar otra sin querer. */
  landmark: (page: Page) => Locator
  /** Lo que hay que tocar para llegar, si no sale al abrir. */
  reach?: (page: Page) => Promise<void>
}

/** Todas las pantallas del juego. Al crear una, se añade aquí. */
const SCREENS: ScreenCase[] = [
  {
    file: 'WelcomeScreen.tsx',
    name: 'Oak da la bienvenida',
    save: NEW_GAME,
    landmark: (page) => button(page, /Soy Oak/),
  },
  {
    file: 'ChooseEggScreen.tsx',
    name: 'Elegir huevo',
    save: { ...NEW_GAME, playerName: 'Ana' },
    landmark: (page) => button(page, 'Toca un huevo'),
  },
  {
    file: 'EggIntroScreen.tsx',
    name: 'Oak explica el huevo',
    save: { ...NEW_GAME, playerName: 'Ana' },
    reach: async (page) => {
      await button(page, 'Huevo de Squirtle').click()
      await button(page, '¡Te elijo a ti!').click()
    },
    landmark: (page) => button(page, getEggIntroMessages('Ana', 'squirtle')[0]),
  },
  {
    file: 'GreetingScreen.tsx',
    name: 'Oak saluda al volver',
    save: playing(hatched('squirtle', NOON), NOON - 2 * GREETING_AFTER_MS),
    landmark: (page) => page.getByText('Toca para seguir'),
  },
  {
    file: 'HatchIntroScreen.tsx',
    name: 'Oak explica cómo cuidarla',
    save: playing(
      createCreature('c1', 'squirtle', NOON - HATCH_DURATION_MS),
      NOON,
    ),
    reach: async (page) => {
      await button(page, 'Abrir el huevo').click()
      await button(page, getBornMessage('Squirtle')).click()
    },
    landmark: (page) =>
      button(page, getHatchIntroMessages('Ana', 'squirtle')[0]),
  },
  ...SPECIES.map((species) => ({
    file: 'EggScreen.tsx',
    name: `Huevo de ${species}`,
    save: playing(createCreature('c1', species, NOON), NOON),
    landmark: (page: Page) =>
      page.locator(`[data-species="${species}"][data-time-of-day="night"]`),
  })),
  ...SPECIES.flatMap((species) =>
    Object.entries(MOMENTS).map(([moment, { name, now }]) => ({
      file: 'HomeScreen.tsx',
      name: `Casa de ${species}, ${name}`,
      save: playing(hatched(species, now), now),
      now,
      landmark: (page: Page) =>
        page.locator(
          `[data-species="${species}"][data-time-of-day="${moment}"]`,
        ),
    })),
  ),
  {
    file: 'UpdateScreen.tsx',
    name: 'Actualización',
    save: playing(hatched('squirtle', NOON), NOON),
    seenVersion: 'anterior',
    landmark: (page) => page.getByText('Actualizando EggPocket…'),
  },
  {
    file: 'ErrorScreen.tsx',
    name: 'Error al guardar',
    save: playing(createCreature('c1', 'squirtle', NOON), NOON),
    reach: async (page) => {
      const warm = button(page, /^Dar calor/)
      // Antes tiene que abrirse bien, con la franja del huevo.
      await expect(warm).toBeVisible()
      await page.evaluate(() => {
        Storage.prototype.setItem = () => {
          throw new Error('Sin espacio')
        }
      })
      await warm.click()
    },
    landmark: (page) => page.getByRole('alert'),
  },
]

/** El color que lee cada móvil para la franja de la hora y el que se ve justo debajo. */
async function readTopColors(page: Page, isIphone: boolean) {
  const screenshot = await page.screenshot()
  return page.evaluate(
    async ({ src, fromBody }) => {
      const image = new Image()
      image.src = src
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = 3
      const context = canvas.getContext('2d', { willReadFrequently: true })
      if (context === null) throw new Error('No hay lienzo')

      const averageColor = () => {
        const { data } = context.getImageData(0, 0, image.width, 3)
        const sum = [0, 0, 0]
        for (const [index, value] of data.entries()) {
          if (index % 4 < 3) sum[index % 4] += value
        }
        return sum.map((value) => Math.round(value / (data.length / 4)))
      }

      context.drawImage(image, 0, 0)
      const background = averageColor()
      context.fillStyle = fromBody
        ? getComputedStyle(document.body).backgroundColor
        : (document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
            ?.content ?? '')
      context.fillRect(0, 0, image.width, 3)
      return { strip: averageColor(), background }
    },
    {
      src: `data:image/png;base64,${screenshot.toString('base64')}`,
      fromBody: isIphone,
    },
  )
}

test('no falta ninguna pantalla en la lista', () => {
  const files = readdirSync('src/ui/screens').filter((file) =>
    file.endsWith('Screen.tsx'),
  )
  expect(new Set(SCREENS.map(({ file }) => file))).toEqual(new Set(files))
})

for (const screen of SCREENS) {
  test(screen.name, async ({ page, safeArea, viewport }) => {
    await page.clock.setFixedTime(screen.now ?? NOON)
    await openGame(page, screen.save, screen.seenVersion)
    await screen.reach?.(page)
    await expect(screen.landmark(page)).toBeVisible()
    // A medio fundido se ven mezcladas la pantalla que se va y la que entra.
    await expect(page.locator('[class*="animate-screen-fade"]')).toHaveCount(0)
    // Hasta que cargan los dibujos, el fondo está a medias.
    await page.evaluate(() =>
      Promise.all(Array.from(document.images, (image) => image.decode())),
    )

    const { strip, background } = await readTopColors(page, safeArea !== null)
    const box = await page.locator('main').boundingBox()
    // La de actualización se va sola: si ya no está, lo medido era otra pantalla.
    await expect(screen.landmark(page)).toBeVisible()

    const gap = Math.max(...strip.map((v, i) => Math.abs(v - background[i])))
    expect(
      gap,
      `La franja es rgb(${strip}) y el fondo, rgb(${background})`,
    ).toBeLessThanOrEqual(MAX_COLOR_GAP)
    expect(box, 'No ocupa toda la pantalla').toEqual({
      x: 0,
      y: 0,
      ...viewport,
    })
  })
}
