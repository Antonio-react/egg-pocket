import { readFileSync } from 'node:fs'
import path from 'node:path'
import { gzipSync } from 'node:zlib'
import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { createCreature } from '../src/game/creature.ts'
import type { SaveData } from '../src/game/types.ts'
import { test } from './installedApp.ts'
import { button, INTRO_URL, NEW_GAME, openGame, playing } from './savedGame.ts'
import {
  charmeleon,
  hatched,
  ivysaur,
  NOON,
  openScreen,
  SCREENS,
  SPECIES,
  wartortle,
} from './screens.ts'

/** Píxeles del dibujo por cada px de pantalla. Con menos, se ve borroso. */
const MIN_DENSITY = 2
/**
 * Los dibujos de las tres crías no llegan al doble donde más grandes se ven (la criatura,
 * en la mano de Oak), pero se ven bien y se quedan así (#122).
 */
const MIN_DENSITY_KEPT = 1.7
const KEPT = /^((bulbasaur|charmander|squirtle)-(day|normal)|charmander-lava)$/
/**
 * Los restos de cáscara de los bebés (384 px) se amplían con `scale-[1.35]` sobre
 * el 43 % de 440 px (255 px -> 1,5). Se mantienen sin recomprimir (#25, #122).
 */
const MIN_DENSITY_EGGSHELL = 1.5
const KEPT_EGGSHELL = /^eggshell-(bulbasaur|charmander|squirtle)$/
/** Con más, el dibujo es mucho más grande de lo que se ve: pesa y no se nota. */
const MAX_DENSITY = 3
/** Los que se ven a menos de 50 px pesan poco y pueden ser algo más grandes. */
const SMALL_PX = 50
const MAX_DENSITY_SMALL = 5
/** De antes de la norma. A las bayas, al reducirlas, les cambiaba el borde en WebKit (#122). */
const BIGGER_KEPT =
  /^(berry-(bulbasaur|charmander|squirtle)-(whole|bitten|last)|moon|moon-shadow|sponge)$/

/** El más ancho y el más alto a la vez: en ningún móvil se ven más grandes. */
const MOST_DEMANDING = { width: 440, height: 1000 }

/** Lo que se baja al abrir. Si al crecer el juego hay que subirlos, se explica en la PR. */
const MAX_FIRST_OPEN_KB = 400
const MAX_PLAYING_KB = 900

// Los dibujos se miden siempre en el caso más exigente, y lo que se baja es igual en todos.
test.skip(({ viewport }) => viewport?.width !== 440, 'Basta con un móvil')

interface SeenImage {
  /** Px de pantalla por píxel del dibujo. */
  scale: number
  /** Lo que mide en la pantalla su lado más largo, en px. */
  size: number
}

declare global {
  interface Window {
    /** De cada dibujo, lo más grande que se ha visto. */
    seenImages: Record<string, SeenImage>
  }
}

/** Apunta a qué tamaño se ve cada dibujo, también a mitad de una animación. */
async function watchImages(page: Page) {
  await page.addInitScript(() => {
    window.seenImages = {}
    const originals = new Map<string, HTMLImageElement>()

    const look = () => {
      for (const element of document.querySelectorAll('img, image')) {
        const url =
          element instanceof SVGImageElement
            ? element.href.baseVal
            : (element as HTMLImageElement).src
        const original = originals.get(url) ?? new Image()
        if (!originals.has(url)) {
          original.src = url
          originals.set(url, original)
        }
        const { width, height } = element.getBoundingClientRect()
        if (original.naturalWidth === 0 || width === 0) continue

        const scales = [
          width / original.naturalWidth,
          height / original.naturalHeight,
        ]
        const fills = getComputedStyle(element).objectFit !== 'contain'
        const scale =
          fills && element instanceof HTMLImageElement
            ? Math.max(...scales)
            : Math.min(...scales)
        const name = url.replace(/^.*\/|-[\w-]{8}\.\w+$/g, '')
        if (scale > (window.seenImages[name]?.scale ?? 0)) {
          window.seenImages[name] = {
            scale,
            size:
              scale * Math.max(original.naturalWidth, original.naturalHeight),
          }
        }
      }
      requestAnimationFrame(look)
    }
    requestAnimationFrame(look)
  })
}

test('mide lo que ocupa el dibujo, no su caja', async ({ page }) => {
  await page.route('**/dibujo.svg', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"/>',
    }),
  )
  await page.route('**/caja', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<img src="/dibujo.svg" style="width: 80px; height: 30px; object-fit: contain">',
    }),
  )
  await watchImages(page)
  await page.goto('/caja')

  // Es cuadrado: en una caja de 80 × 30 se ve a 30 × 30. WebKit da 29,999998.
  await expect
    .poll(() =>
      page.evaluate(() => Math.round(window.seenImages['dibujo.svg']?.size)),
    )
    .toBe(30)
})

test('cada dibujo tiene el tamaño que necesita', async ({ context }) => {
  test.setTimeout(120_000)
  const seen: Record<string, SeenImage> = {}

  const visit = async (open: (page: Page) => Promise<void>) => {
    const page = await context.newPage()
    await page.setViewportSize(MOST_DEMANDING)
    await watchImages(page)
    await open(page)
    const images = await page.evaluate(() => {
      // La siguiente visita empieza sin partida.
      localStorage.clear()
      return window.seenImages
    })
    for (const [name, image] of Object.entries(images)) {
      if (image.scale > (seen[name]?.scale ?? 0)) seen[name] = image
    }
    await page.close()
  }

  for (const screen of SCREENS) {
    await visit((page) => openScreen(page, screen))
  }
  for (const species of SPECIES) {
    const home = playing(hatched(species, NOON), NOON)
    await visit(async (page) => {
      await page.clock.setFixedTime(NOON)
      await openGame(page, home)
      await button(page, /^Comer/).click()
      await expect(page.locator('[data-layer="eat-berry"]')).toBeVisible()
      await expect(button(page, /^Comer/)).toBeVisible()
    })
    await visit(async (page) => {
      await page.clock.setFixedTime(NOON)
      await openGame(page, home)
      await button(page, /^Limpiar/).click()
      await expect(page.locator('[data-layer="sponge"]')).toBeVisible()
    })
  }

  // Visita las 11 piezas por capas de Ivysaur (#25): cuerpos, caras, barros y comer.
  const waitDecoded = (page: Page) =>
    page.evaluate(async () => {
      await Promise.all(
        Array.from(document.images, (img) => img.decode().catch(() => {})),
      )
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      )
    })
  // Cada bocado dura menos de medio segundo y `toBeVisible` puede tardar eso en volver a
  // mirar, así que a veces se lo salta. `waitForFunction` mira en cada fotograma.
  const waitPhase = (page: Page, phase: string) =>
    page.waitForFunction(
      (phase) => document.querySelector(`[data-phase="${phase}"]`) !== null,
      phase,
      { timeout: 10_000 },
    )
  const ivysaurBase = ivysaur(NOON)
  const ivysaurNeeds = (
    satiety: number,
    hygiene: number,
    happiness: number,
  ) => ({
    ...ivysaurBase,
    needs: { ...ivysaurBase.needs, satiety, hygiene, happiness },
  })
  const ivysaurCases = [
    playing(ivysaurNeeds(90, 90, 90), NOON), // happy
    playing(ivysaurNeeds(60, 15, 60), NOON), // dirty (standing mud + dirty face)
    playing(ivysaurNeeds(15, 15, 15), NOON), // sad-dirty (worried body + worried mud + tears)
    playing(ivysaurNeeds(60, 15, 60), Date.parse('2026-12-18T23:00+01:00')), // sleeping-dirty
  ]
  for (const [index, save] of ivysaurCases.entries()) {
    const at = index === 3 ? Date.parse('2026-12-18T23:00+01:00') : NOON
    await visit(async (page) => {
      await page.clock.setFixedTime(at)
      await openGame(page, save)
      await expect(page.locator('[data-layered="true"]')).toBeVisible()
      await waitDecoded(page)
      if (index === 3) {
        // Abre un ojo para medir `ivysaur-face-peeking`.
        await button(page, /^Despertar a Ivysaur/).click()
        await expect(page.locator('[data-pose="peeking-dirty"]')).toBeVisible()
        await waitDecoded(page)
      }
    })
  }
  await visit(async (page) => {
    // En Playwright viene `reducedMotion: 'reduce'` y saltaríamos los bocados.
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.clock.setFixedTime(NOON)
    await openGame(page, playing(ivysaurNeeds(50, 90, 80), NOON))
    await button(page, /^Comer/).click()
    await waitPhase(page, 'bite1')
    await waitDecoded(page)
    await waitPhase(page, 'chew1')
    await waitDecoded(page)
    await expect(button(page, /^Comer/)).toBeVisible()
  })

  // Visita las 13 piezas por capas de Charmeleon (#25) y la baya Caoca mordida.
  const charmeleonBase = charmeleon(NOON)
  const charmeleonNeeds = (
    satiety: number,
    hygiene: number,
    happiness: number,
  ) => ({
    ...charmeleonBase,
    needs: { ...charmeleonBase.needs, satiety, hygiene, happiness },
  })
  const charmeleonCases = [
    playing(charmeleonNeeds(90, 90, 90), NOON), // happy
    playing(charmeleonNeeds(60, 15, 60), NOON), // dirty
    playing(charmeleonNeeds(15, 15, 15), NOON), // sad-dirty
    playing(charmeleonNeeds(60, 15, 60), Date.parse('2026-12-18T23:00+01:00')), // sleeping-dirty
  ]
  for (const [index, save] of charmeleonCases.entries()) {
    const at = index === 3 ? Date.parse('2026-12-18T23:00+01:00') : NOON
    await visit(async (page) => {
      await page.clock.setFixedTime(at)
      await openGame(page, save)
      await expect(page.locator('[data-layered="true"]')).toBeVisible()
      await waitDecoded(page)
      if (index === 3) {
        await button(page, /^Despertar a Charmeleon/).click()
        await expect(page.locator('[data-pose="peeking-dirty"]')).toBeVisible()
        await waitDecoded(page)
      }
    })
  }
  await visit(async (page) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.clock.setFixedTime(NOON)
    await openGame(page, playing(charmeleonNeeds(50, 15, 80), NOON))
    await button(page, /^Comer/).click()
    await waitPhase(page, 'bite1')
    await waitDecoded(page)
    await waitPhase(page, 'chew1')
    await waitDecoded(page)
    await waitPhase(page, 'bite2')
    await waitDecoded(page)
    await expect(button(page, /^Comer/)).toBeVisible()
  })

  // Visita las 13 piezas por capas de Wartortle (#25) y la baya Aranja mordida.
  const wartortleBase = wartortle(NOON)
  const wartortleNeeds = (
    satiety: number,
    hygiene: number,
    happiness: number,
  ) => ({
    ...wartortleBase,
    needs: { ...wartortleBase.needs, satiety, hygiene, happiness },
  })
  const wartortleCases = [
    playing(wartortleNeeds(90, 90, 90), NOON), // happy
    playing(wartortleNeeds(60, 15, 60), NOON), // dirty
    playing(wartortleNeeds(15, 15, 15), NOON), // sad-dirty
    playing(wartortleNeeds(60, 15, 60), Date.parse('2026-12-18T23:00+01:00')), // sleeping-dirty
  ]
  for (const [index, save] of wartortleCases.entries()) {
    const at = index === 3 ? Date.parse('2026-12-18T23:00+01:00') : NOON
    await visit(async (page) => {
      await page.clock.setFixedTime(at)
      await openGame(page, save)
      await expect(page.locator('[data-layered="true"]')).toBeVisible()
      await waitDecoded(page)
      if (index === 3) {
        await button(page, /^Despertar a Wartortle/).click()
        await expect(page.locator('[data-pose="peeking-dirty"]')).toBeVisible()
        await waitDecoded(page)
      }
    })
  }
  await visit(async (page) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.clock.setFixedTime(NOON)
    await openGame(page, playing(wartortleNeeds(50, 15, 80), NOON))
    await button(page, /^Comer/).click()
    await waitPhase(page, 'bite1')
    await waitDecoded(page)
    await waitPhase(page, 'chew1')
    await waitDecoded(page)
    await waitPhase(page, 'bite2')
    await waitDecoded(page)
    await expect(button(page, /^Comer/)).toBeVisible()
  })

  // Si una de estas no sale, la prueba no está mirando lo que cree.
  expect(Object.keys(seen)).toEqual(
    expect.arrayContaining([
      'oak',
      'moon',
      'moon-shadow',
      'sponge',
      'charmander-lava',
      'ivysaur-body-standing',
      'ivysaur-body-worried',
      'ivysaur-body-sleeping',
      'ivysaur-face-happy',
      'ivysaur-face-dirty',
      'ivysaur-face-eat-bite',
      'ivysaur-face-eat-chew',
      'ivysaur-face-peeking',
      'ivysaur-mud-standing',
      'ivysaur-mud-worried',
      'ivysaur-mud-sleeping',
      'charmeleon-body-standing',
      'charmeleon-body-eating',
      'charmeleon-body-worried',
      'charmeleon-body-sleeping',
      'charmeleon-face-happy',
      'charmeleon-face-dirty',
      'charmeleon-face-eat-bite',
      'charmeleon-face-eat-chew',
      'charmeleon-face-peeking',
      'charmeleon-mud-standing',
      'charmeleon-mud-eating',
      'charmeleon-hands-eating-dirty',
      'charmeleon-mud-worried',
      'charmeleon-mud-sleeping',
      'berry-charmander-bitten',
      'berry-charmander-last',
      'wartortle-body-standing',
      'wartortle-body-eating',
      'wartortle-body-worried',
      'wartortle-body-sleeping',
      'wartortle-face-happy',
      'wartortle-face-dirty',
      'wartortle-face-eat-bite',
      'wartortle-face-eat-chew',
      'wartortle-face-peeking',
      'wartortle-mud-standing',
      'wartortle-mud-eating',
      'wartortle-hands-eating-dirty',
      'wartortle-mud-worried',
      'wartortle-mud-sleeping',
      'berry-squirtle-bitten',
      'berry-squirtle-last',
      'tears-left',
      'tears-right',
      ...SPECIES.flatMap((species) => [
        `${species}-day`,
        `${species}-normal`,
        `egg-${species}`,
        `eggshell-${species}`,
        `berry-${species}-whole`,
      ]),
    ]),
  )

  const densities = Object.entries(seen).map(([name, { scale, size }]) => ({
    name,
    size: Math.round(size),
    density: Number((1 / scale).toFixed(2)),
  }))
  expect(
    densities.filter(
      ({ name, density }) =>
        density <
        (KEPT_EGGSHELL.test(name)
          ? MIN_DENSITY_EGGSHELL
          : KEPT.test(name)
            ? MIN_DENSITY_KEPT
            : MIN_DENSITY),
    ),
    'Se verían borrosos: hay que hacerlos más grandes',
  ).toEqual([])
  expect(
    densities.filter(
      ({ name, size, density }) =>
        density > (size < SMALL_PX ? MAX_DENSITY_SMALL : MAX_DENSITY) &&
        !BIGGER_KEPT.test(name),
    ),
    'Son mucho más grandes de lo que se ven: hay que hacerlos a su medida',
  ).toEqual([])
})

/** Abre el juego y devuelve los archivos que se bajan, con lo que se adelanta de fondo. */
async function getDownloads(page: Page, save: SaveData): Promise<string[]> {
  const paths = new Set<string>()
  page.on('request', (request) => {
    const { pathname } = new URL(request.url())
    paths.add(pathname === '/' ? '/index.html' : pathname)
  })
  await openGame(page, save, undefined, INTRO_URL)
  await expect(button(page, /Toca para empezar/)).toBeVisible()
  await page.waitForLoadState('networkidle')

  // Chrome baja también el icono de la pestaña, pero el navegador de pruebas no lo pide.
  const icon = await page.locator('link[rel="icon"]').getAttribute('href')
  if (icon === null) throw new Error('La pestaña no tiene icono')
  return [...paths.add(icon)]
}

function readBuilt(pathname: string): Buffer {
  return readFileSync(path.join('dist', pathname))
}

/** En KB, como viajan: el código y los estilos se comprimen; lo demás ya lo está. */
function getWeight(paths: string[]): number {
  const bytes = paths.map((pathname) => {
    const file = readBuilt(pathname)
    return /\.(html|js|css)$/.test(pathname)
      ? gzipSync(file).length
      : file.length
  })
  return bytes.reduce((sum, size) => sum + size, 0) / 1024
}

test('la primera vez se baja poco', async ({ page }) => {
  const downloads = await getDownloads(page, NEW_GAME)

  expect(downloads.filter((file) => file.includes('/intro-'))).toHaveLength(4)
  // La música, solo si se activa: `intro.e2e.ts`.
  expect(downloads.filter((file) => file.endsWith('.m4a'))).toEqual([])

  // Con menos archivos, la prueba habría mirado antes de tiempo.
  expect(downloads.some((file) => file.includes('/oak-'))).toBe(true)
  expect(getWeight(downloads)).toBeLessThan(MAX_FIRST_OPEN_KB)
})

for (const species of SPECIES) {
  const others = SPECIES.filter((id) => id !== species)

  for (const [name, creature] of [
    [`el huevo de ${species}`, createCreature('c1', species, NOON)],
    [species, hatched(species, NOON)],
  ] as const) {
    test(`con ${name} se baja solo lo suyo`, async ({ page }) => {
      await page.clock.setFixedTime(NOON)
      const downloads = await getDownloads(page, playing(creature, NOON))

      expect(downloads.some((file) => file.includes(`/${species}-`))).toBe(true)
      expect(
        downloads.filter((file) => others.some((id) => file.includes(id))),
      ).toEqual([])
      expect(getWeight(downloads)).toBeLessThan(MAX_PLAYING_KB)
    })
  }
}

test('con Ivysaur (fase 2) se baja solo lo suyo y no los sprites de bebé', async ({
  page,
}) => {
  await page.clock.setFixedTime(NOON)
  const downloads = await getDownloads(page, playing(ivysaur(NOON), NOON))

  expect(downloads.some((file) => file.includes('/ivysaur-'))).toBe(true)
  expect(
    downloads.filter(
      (file) =>
        /charmander|charmeleon|squirtle|wartortle/.test(file) ||
        /\/bulbasaur-(normal|happy|sad|hungry|dirty|sleeping|peeking|eat-)/.test(
          file,
        ),
    ),
  ).toEqual([])
  expect(getWeight(downloads)).toBeLessThan(MAX_PLAYING_KB)
})

test('con Charmeleon (fase 2) se baja solo lo suyo y no los sprites de bebé', async ({
  page,
}) => {
  await page.clock.setFixedTime(NOON)
  const downloads = await getDownloads(page, playing(charmeleon(NOON), NOON))

  expect(downloads.some((file) => file.includes('/charmeleon-'))).toBe(true)
  expect(
    downloads.filter(
      (file) =>
        /bulbasaur|ivysaur|squirtle|wartortle/.test(file) ||
        /\/charmander-(normal|happy|sad|hungry|dirty|sleeping|peeking|eat-)/.test(
          file,
        ),
    ),
  ).toEqual([])
  expect(getWeight(downloads)).toBeLessThan(MAX_PLAYING_KB)
})

test('con Wartortle (fase 2) se baja solo lo suyo y no los sprites de bebé', async ({
  page,
}) => {
  await page.clock.setFixedTime(NOON)
  const downloads = await getDownloads(page, playing(wartortle(NOON), NOON))

  expect(downloads.some((file) => file.includes('/wartortle-'))).toBe(true)
  expect(
    downloads.filter(
      (file) =>
        /bulbasaur|ivysaur|charmander|charmeleon/.test(file) ||
        /\/squirtle-(normal|happy|sad|hungry|dirty|sleeping|peeking|eat-)/.test(
          file,
        ),
    ),
  ).toEqual([])
  expect(getWeight(downloads)).toBeLessThan(MAX_PLAYING_KB)
})

test('quien juega no se baja la página de pruebas ni la galería', async ({
  page,
}) => {
  const downloads = await getDownloads(page, NEW_GAME)
  const code = downloads
    .filter((file) => file.endsWith('.js'))
    .map((file) => readBuilt(file).toString())
    .join('\n')

  expect(code).toContain('Dar calor')
  expect(code).not.toContain('Empezar de cero')
  expect(code).not.toContain('provisional')
})

for (const [url, title] of [
  ['/?pruebas', 'EggPocket · pruebas'],
  ['/?galeria', 'Galería provisional'],
]) {
  test(`${url} se sigue abriendo`, async ({ page }) => {
    await page.goto(url)

    await expect(page.getByText(title)).toBeVisible()
  })
}
