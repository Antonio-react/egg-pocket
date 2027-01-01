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
import {
  button,
  GAME_URL,
  INTRO_URL,
  NEW_GAME,
  openGame,
  playing,
} from './savedGame.ts'

export const SPECIES: SpeciesId[] = ['bulbasaur', 'charmander', 'squirtle']

/** El mismo día a tres horas, para que la prueba no dependa de cuándo se pase. */
const MOMENTS: Record<TimeOfDay, { name: string; now: number }> = {
  day: { name: 'de día', now: Date.parse('2026-12-18T12:00+01:00') },
  afternoon: { name: 'de tarde', now: Date.parse('2026-12-18T17:00+01:00') },
  night: { name: 'de noche', now: Date.parse('2026-12-18T23:00+01:00') },
}
export const NOON = MOMENTS.day.now

export function hatched(species: SpeciesId, now: number): Creature {
  const readyToHatch = createCreature('c1', species, now - HATCH_DURATION_MS)
  return hatchCreature(readyToHatch, now)
}

export function ivysaur(
  now: number,
  overrides: Partial<Creature> = {},
): Creature {
  const base = hatched('bulbasaur', now)
  return {
    ...base,
    stage: 2,
    level: 16,
    nickname: 'Ivysaur',
    // A nivel 16 ya no quedan restos de cáscara del nacimiento.
    needs: { ...base.needs, hygiene: 80 },
    ...overrides,
  }
}

export function charmeleon(
  now: number,
  overrides: Partial<Creature> = {},
): Creature {
  const base = hatched('charmander', now)
  return {
    ...base,
    stage: 2,
    level: 16,
    nickname: 'Charmeleon',
    needs: { ...base.needs, hygiene: 80 },
    ...overrides,
  }
}

export function wartortle(
  now: number,
  overrides: Partial<Creature> = {},
): Creature {
  const base = hatched('squirtle', now)
  return {
    ...base,
    stage: 2,
    level: 16,
    nickname: 'Wartortle',
    // A nivel 16 ya no quedan restos de cáscara del nacimiento.
    needs: { ...base.needs, hygiene: 80 },
    ...overrides,
  }
}

export interface ScreenCase {
  /** Archivo de `src/ui/screens/`. */
  file: string
  name: string
  save: SaveData
  /** Hora a la que se abre el juego. */
  now?: number
  seenVersion?: string
  /** Con la intro delante. Las demás pantallas se la saltan. */
  withIntro?: boolean
  /** Lo que solo se ve en esta pantalla, para no comprobar otra sin querer. */
  landmark: (page: Page) => Locator
  /** Lo que hay que tocar para llegar, si no sale al abrir. */
  reach?: (page: Page) => Promise<void>
}

/** Todas las pantallas del juego. Al crear una, se añade aquí. */
export const SCREENS: ScreenCase[] = [
  {
    file: 'IntroScreen.tsx',
    name: 'Intro',
    save: NEW_GAME,
    withIntro: true,
    landmark: (page) => button(page, /Toca para empezar/),
  },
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
    file: 'HomeScreen.tsx',
    name: 'Casa de ivysaur, de día',
    save: playing(ivysaur(NOON), NOON),
    now: NOON,
    landmark: (page: Page) =>
      page.locator('[data-species="bulbasaur"][data-time-of-day="day"]'),
  },
  {
    file: 'HomeScreen.tsx',
    name: 'Casa de charmeleon, de día',
    save: playing(charmeleon(NOON), NOON),
    now: NOON,
    landmark: (page: Page) =>
      page.locator('[data-species="charmander"][data-time-of-day="day"]'),
  },
  {
    file: 'HomeScreen.tsx',
    name: 'Casa de wartortle, de día',
    save: playing(wartortle(NOON), NOON),
    now: NOON,
    landmark: (page: Page) =>
      page.locator('[data-species="squirtle"][data-time-of-day="day"]'),
  },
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

/** Abre esa pantalla y espera a que se vea entera, con todos sus dibujos. */
export async function openScreen(page: Page, screen: ScreenCase) {
  await page.clock.setFixedTime(screen.now ?? NOON)
  await openGame(
    page,
    screen.save,
    screen.seenVersion,
    screen.withIntro ? INTRO_URL : GAME_URL,
  )
  await screen.reach?.(page)
  await expect(screen.landmark(page)).toBeVisible()
  // A medio fundido se ven mezcladas la pantalla que se va y la que entra.
  await expect(page.locator('[class*="animate-screen-fade"]')).toHaveCount(0)
  // Hasta que cargan los dibujos, el fondo está a medias.
  await page.evaluate(() =>
    Promise.all(Array.from(document.images, (image) => image.decode())),
  )
}
