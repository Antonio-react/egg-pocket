import { readdirSync } from 'node:fs'
import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { test } from './installedApp.ts'
import { openScreen, SCREENS } from './screens.ts'

/** Diferencia de color que a simple vista no se nota, de 255. */
const MAX_COLOR_GAP = 6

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
    await openScreen(page, screen)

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
