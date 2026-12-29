import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { test } from './installedApp.ts'
import { button, INTRO_URL, NEW_GAME, openGame, playing } from './savedGame.ts'
import { hatched, NOON } from './screens.ts'

const HOME = playing(hatched('squirtle', NOON), NOON)
const MOVING = { contextOptions: { reducedMotion: 'no-preference' } } as const

async function openIntro(page: Page, save = HOME, seenVersion?: string) {
  await page.clock.setFixedTime(NOON)
  await openGame(page, save, seenVersion, INTRO_URL)
}

/** El color del dibujo en un punto, en partes del ancho y del alto. */
function readColor(page: Page, x: number, y: number) {
  return page.locator('canvas').evaluate(
    (element, at) => {
      const canvas = element as HTMLCanvasElement
      const context = canvas.getContext('2d')
      if (context === null) throw new Error('No hay lienzo')
      const { data } = context.getImageData(
        Math.round(canvas.width * at.x),
        Math.round(canvas.height * at.y),
        1,
        1,
      )
      return [...data.slice(0, 3)]
    },
    { x, y },
  )
}

test.describe('con «reducir movimiento»', () => {
  test('sale la imagen final, quieta, y un toque entra en el juego', async ({
    page,
  }) => {
    await openIntro(page)
    const start = button(page, /EggPocket.*Toca para empezar/)
    await expect(start).toBeVisible()
    await expect(button(page, 'Música')).toHaveCount(0)

    // El huevo ya está abierto en el centro, con el nombre encima.
    const [red, green, blue] = await readColor(page, 0.5, 0.7)
    expect(Math.min(red, green, blue)).toBeGreaterThan(150)
    const before = await page.locator('canvas').screenshot()
    await page.waitForTimeout(500)
    expect(await page.locator('canvas').screenshot()).toEqual(before)

    await start.click()
    await expect(button(page, /^Comer/)).toBeVisible()
    await expect(page.locator('canvas')).toHaveCount(0)
  })

  // El navegador avisa del tamaño cuando puede: la imagen no espera a ese aviso.
  test('con el nombre ya sale el dibujo, aunque no llegue el aviso del tamaño', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    })
    await openIntro(page)
    await expect(button(page, /Toca para empezar/)).toBeVisible()

    const [red, green, blue] = await readColor(page, 0.5, 0.7)
    expect(Math.min(red, green, blue)).toBeGreaterThan(150)
  })

  test('los textos caben en la pantalla y no se pisan', async ({ page }) => {
    await openIntro(page)
    const title = page.getByText('EggPocket', { exact: true })
    const start = page.getByText('Toca para empezar')
    await expect(start).toBeVisible()

    for (const [width, height] of [
      [320, 568],
      [440, 1000],
      [0, 0],
    ]) {
      const original = page.viewportSize()
      if (width > 0) await page.setViewportSize({ width, height })
      const screen = page.viewportSize()
      for (const text of [title, start]) {
        const box = await text.evaluate((element) => {
          const range = document.createRange()
          range.selectNodeContents(element)
          const { left, right, top, bottom } = range.getBoundingClientRect()
          return { left, right, top, bottom }
        })
        expect(box.left).toBeGreaterThanOrEqual(8)
        expect(box.right).toBeLessThanOrEqual((screen?.width ?? 0) - 8)
        expect(box.top).toBeGreaterThanOrEqual(0)
        // Por encima de la raya del iPhone y de sus esquinas redondeadas.
        expect(box.bottom).toBeLessThanOrEqual((screen?.height ?? 0) - 50)
      }
      if (original !== null) await page.setViewportSize(original)
    }
  })
})

test.describe('en movimiento', () => {
  test.use(MOVING)

  test('acaba con el nombre del juego y un toque entra', async ({
    page,
    viewport,
  }) => {
    test.skip((viewport?.width ?? 0) < 400, 'Basta con un iPhone y un Android')
    test.setTimeout(60_000)
    await openIntro(page)
    // Al principio solo está el cielo de noche.
    await expect(button(page, 'Saltar la intro')).toBeVisible()
    await expect
      .poll(async () => {
        const [red, green, blue] = await readColor(page, 0.5, 0.7)
        return blue - Math.max(red, green)
      })
      .toBeGreaterThan(0)

    const start = button(page, /EggPocket.*Toca para empezar/)
    await expect(start).toBeVisible({ timeout: 45_000 })
    await start.click()
    await expect(button(page, /^Comer/)).toBeVisible()
  })

  // Al quitar la pantalla, el dibujo mide 0 px y el juego se quedaba colgado.
  test('un toque a mitad entra en el juego', async ({ page }) => {
    await openIntro(page)
    await button(page, 'Saltar la intro').click()

    await expect(button(page, /^Comer/)).toBeVisible()
    await button(page, /^Comer/).click()
    await expect(page.locator('[data-layer="eat-berry"]')).toBeVisible()
  })

  test('tocar varias veces seguidas no toca nada del juego', async ({
    page,
  }) => {
    await openIntro(page)
    const skip = button(page, 'Saltar la intro')
    await expect(skip).toBeVisible()
    await skip.evaluate((element: HTMLElement) => {
      for (let i = 0; i < 4; i++) element.click()
    })

    await expect(button(page, /^Comer/)).toBeVisible()
    await expect(page.locator('[data-layer="eat-berry"]')).toHaveCount(0)
  })

  test('al cambiar el tamaño, el dibujo sigue ocupando toda la pantalla', async ({
    page,
  }) => {
    await openIntro(page)
    await expect(button(page, 'Saltar la intro')).toBeVisible()
    const measure = () =>
      page.locator('canvas').evaluate((element) => {
        const canvas = element as HTMLCanvasElement
        return [
          canvas.width / canvas.clientWidth,
          canvas.height / canvas.clientHeight,
        ].map((density) => Math.round(density * 10) / 10)
      })
    const density = await page.evaluate(() =>
      Math.min(2.5, window.devicePixelRatio),
    )
    await expect.poll(measure).toEqual([density, density])

    await page.setViewportSize({ width: 350, height: 600 })
    await expect.poll(measure).toEqual([density, density])
  })

  test('el botón de la música queda por debajo del difuminado de la hora', async ({
    page,
    safeArea,
  }) => {
    await openIntro(page)
    const box = await button(page, 'Música').boundingBox()

    expect(box?.y).toBeCloseTo(12 + (safeArea?.top ?? 0) * 1.4, 0)
    expect(box?.width).toBeGreaterThanOrEqual(44)
    expect(box?.height).toBeGreaterThanOrEqual(44)
  })

  test('la música se baja al activarla, no entra en el juego y se apaga al entrar', async ({
    page,
  }) => {
    const downloads: string[] = []
    page.on('request', (request) => {
      if (request.url().endsWith('.m4a')) downloads.push(request.url())
    })
    await page.addInitScript(() => {
      if (typeof AudioContext === 'undefined') return
      const states: AudioContext[] = []
      Object.assign(window, { introAudio: states })
      window.AudioContext = class extends AudioContext {
        constructor() {
          super()
          states.push(this)
        }
      }
    })
    await openIntro(page)
    const music = button(page, 'Música')
    await expect(music).toHaveAttribute('aria-pressed', 'false')
    expect(downloads).toEqual([])

    await music.click()
    await expect(music).toHaveAttribute('aria-pressed', 'true')
    await expect(button(page, 'Saltar la intro')).toBeVisible()

    // El WebKit de Windows no tiene sonido: allí solo se mira que no estorbe.
    const hasSound = await page.evaluate(
      () => typeof AudioContext !== 'undefined',
    )
    if (hasSound) await expect.poll(() => downloads.length).toBe(1)

    await button(page, 'Saltar la intro').click()
    await expect(button(page, /^Comer/)).toBeVisible()
    if (!hasSound) return
    await expect
      .poll(() =>
        page.evaluate(() =>
          (window as unknown as { introAudio: AudioContext[] }).introAudio.map(
            ({ state }) => state,
          ),
        ),
      )
      .toEqual(['closed'])
  })
})

test('sale cada vez que se abre, y detrás la actualización si la hay', async ({
  page,
}) => {
  const update = page.getByText('Actualizando EggPocket…')
  await openIntro(page, HOME, 'anterior')
  await expect(button(page, /Toca para empezar/)).toBeVisible()
  await expect(update).toHaveCount(0)

  // Si se cierra sin pasar la intro, el aviso no se pierde.
  await page.reload()
  await button(page, /Toca para empezar/).click()
  await expect(update).toBeVisible()
  await expect(button(page, /^Comer/)).toBeVisible()

  // La siguiente vez ya no hay nada nuevo: de la intro al juego.
  await page.reload()
  await button(page, /Toca para empezar/).click()
  await expect(button(page, /^Comer/)).toBeVisible()
  await expect(update).toHaveCount(0)
})

test('si se cierra a mitad de la actualización, no se repite', async ({
  page,
}) => {
  const update = page.getByText('Actualizando EggPocket…')
  await openIntro(page, HOME, 'anterior')
  await button(page, /Toca para empezar/).click()
  await expect(update).toBeVisible()

  await page.reload()
  await button(page, /Toca para empezar/).click()
  await expect(button(page, /^Comer/)).toBeVisible()
  await expect(update).toHaveCount(0)
})

test('mientras llega el código, todo es del azul de la intro', async ({
  page,
}) => {
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/*.js', async (route) => {
    await held
    await route.fallback()
  })
  await page.goto(INTRO_URL, { waitUntil: 'commit' })
  await expect(page.locator('#root')).toBeAttached()

  // Lo que se ve de verdad, con los estilos ya puestos y nada pintado encima.
  await page.waitForFunction(() => document.styleSheets.length > 0)
  const colors = await page.evaluate(() => {
    const read = (element: Element) => getComputedStyle(element).backgroundColor
    return {
      page: read(document.documentElement),
      iphone: read(document.body),
      android: document
        .querySelector('meta[name="theme-color"]')
        ?.getAttribute('content'),
      empty: document.getElementById('root')?.childElementCount,
    }
  })
  expect(colors).toEqual({
    page: 'rgb(29, 27, 71)',
    iphone: 'rgb(29, 27, 71)',
    android: '#1d1b47',
    empty: 0,
  })

  release()
  await expect(button(page, /Toca para empezar/)).toBeVisible()
})

test('la primera vez, detrás viene Oak', async ({ page }) => {
  await openIntro(page, NEW_GAME)
  await button(page, /Toca para empezar/).click()

  await expect(button(page, /Soy Oak/)).toBeVisible()
})

test('si los dibujos no llegan, se puede entrar igual', async ({ page }) => {
  await page.route(/\/intro-.*\.webp$/, (route) => route.abort())
  await openIntro(page)
  await button(page, /Toca para empezar/).click()

  await expect(button(page, /^Comer/)).toBeVisible()
})
