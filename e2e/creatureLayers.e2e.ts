import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

/**
 * Los fallos que más se repiten al dibujar una criatura por capas (#170) y que se pueden
 * medir. Las criaturas nuevas entran solas por el nombre de sus archivos. Los límites salen
 * de comparar las versiones con fallos de Ivysaur, Charmeleon y Wartortle con las corregidas.
 */
const FOLDER = path.join(import.meta.dirname, '../src/assets/creatures')

const BODIES = ['standing', 'worried', 'sleeping']
const FACES = ['happy', 'dirty', 'eat-bite', 'eat-chew', 'peeking']

/** Borde más claro que el dibujo, en %. Con fallo, 43; corregido, 0,2 como mucho. */
const MAX_LIGHT_EDGE = 2
/** Motas sueltas en el barro. Con fallo, de 98 a 194; corregido, 69 como mucho. */
const MAX_MUD_SPECKS = 80
/** Barro que no es marrón, en %. Con fallo, de 33 a 43; corregido, 25 como mucho. */
const MAX_NOT_BROWN = 30
/** Barro fuera del cuerpo, en %: solo se admite el suavizado del borde. */
const MAX_MUD_OUTSIDE = 1
/** Lo que puede variar la altura de los pies o de la cabeza, en % del alto del dibujo. */
const MAX_JUMP = 0.5

interface Layer {
  /** Trozos sueltos de menos de 60 píxeles. */
  specks: number
  /** % del borde que es mucho más claro que el dibujo de al lado. */
  lightEdge: number
  /** % que no es marrón. */
  notBrown: number
  /** % que se sale del cuerpo, si se ha dado uno. */
  outside: number
  /** Dónde empieza y acaba el dibujo, en % del alto. */
  top: number
  bottom: number
}

const files = readdirSync(FOLDER)
const creatures = files
  .filter((file) => file.endsWith('-body-standing.webp'))
  .map((file) => file.replace('-body-standing.webp', ''))

function listLayers(creature: string, kind: 'body' | 'face' | 'mud'): string[] {
  const start = `${creature}-${kind}-`
  return files
    .filter((file) => file.startsWith(start) && file.endsWith('.webp'))
    .map((file) => file.slice(start.length, -'.webp'.length))
}

function readLayer(name: string): string {
  const data = readFileSync(path.join(FOLDER, `${name}.webp`), 'base64')
  return `data:image/webp;base64,${data}`
}

/** Mide una capa. Con `body`, mira también si se sale de ese cuerpo. */
async function measure(
  page: Page,
  name: string,
  body?: string,
): Promise<Layer> {
  return page.evaluate(
    async ([layerUrl, bodyUrl]) => {
      async function getPixels(url: string) {
        const image = new Image()
        image.src = url
        await image.decode()
        const canvas = document.createElement('canvas')
        canvas.width = image.naturalWidth
        canvas.height = image.naturalHeight
        const context = canvas.getContext('2d')
        if (!context) throw new Error('El navegador no puede leer el dibujo')
        context.drawImage(image, 0, 0)
        return context.getImageData(0, 0, canvas.width, canvas.height)
      }

      const { data, width, height } = await getPixels(layerUrl)
      const under = bodyUrl ? (await getPixels(bodyUrl)).data : null
      const alpha = (pixel: number) => data[pixel * 4 + 3]
      const light = (pixel: number) =>
        0.3 * data[pixel * 4] +
        0.59 * data[pixel * 4 + 1] +
        0.11 * data[pixel * 4 + 2]

      let specks = 0
      const seen = new Uint8Array(width * height)
      for (let start = 0; start < seen.length; start += 1) {
        if (seen[start] || alpha(start) < 40) continue
        const pending = [start]
        seen[start] = 1
        let size = 0
        for (let pixel = pending.pop(); pixel !== undefined;) {
          size += 1
          const x = pixel % width
          for (const dy of [-width, 0, width]) {
            for (const dx of [-1, 0, 1]) {
              const next = pixel + dy + dx
              const isInside = x + dx >= 0 && x + dx < width
              if (!isInside || seen[next] !== 0 || alpha(next) < 40) continue
              seen[next] = 1
              pending.push(next)
            }
          }
          pixel = pending.pop()
        }
        if (size < 60) specks += 1
      }

      let painted = 0
      let notBrown = 0
      let outside = 0
      let edge = 0
      let lightEdge = 0
      let top = height
      let bottom = 0
      for (let pixel = 0; pixel < seen.length; pixel += 1) {
        if (alpha(pixel) < 60) continue
        const x = pixel % width
        const y = Math.floor(pixel / width)
        const [red, green, blue] = data.subarray(pixel * 4, pixel * 4 + 3)

        painted += 1
        if ((red - blue) / (Math.max(red, green, blue) + 1) < 0.2) notBrown += 1
        if (under && under[pixel * 4 + 3] < 30) outside += 1
        if (alpha(pixel) > 128) {
          top = Math.min(top, y)
          bottom = Math.max(bottom, y)
        }

        if (x < 5 || x >= width - 5 || y < 5 || y >= height - 5) continue
        const out = [-1, 1, -width, width].find((to) => alpha(pixel + to) < 30)
        if (out === undefined) continue
        edge += 1
        // El mismo sitio, cuatro píxeles hacia dentro del dibujo.
        const inner = pixel - out * 4
        const isLighter = light(pixel) > 170 && light(pixel) - light(inner) > 50
        if (alpha(inner) > 200 && isLighter) lightEdge += 1
      }

      const percent = (part: number, total: number) =>
        (100 * part) / Math.max(1, total)
      return {
        specks,
        lightEdge: percent(lightEdge, edge),
        notBrown: percent(notBrown, painted),
        outside: percent(outside, painted),
        top: percent(top, height),
        bottom: percent(bottom, height),
      }
    },
    [readLayer(name), body ? readLayer(body) : ''],
  )
}

// Son los mismos archivos en todos los móviles: basta con mirarlos una vez.
test.skip(({ viewport }) => viewport?.width !== 412, 'Basta con un móvil')

test('hay criaturas por capas que mirar', () => {
  expect(creatures).toContain('ivysaur')
})

for (const creature of creatures) {
  test.describe(creature, () => {
    test('no le falta ninguna capa', () => {
      const bodies = listLayers(creature, 'body')

      expect(bodies).toEqual(expect.arrayContaining(BODIES))
      expect(listLayers(creature, 'face')).toEqual(
        expect.arrayContaining(FACES),
      )
      expect(listLayers(creature, 'mud'), 'Un barro por cuerpo').toEqual(bodies)
    })

    test('los cuerpos no tienen motas ni el borde claro', async ({ page }) => {
      for (const pose of listLayers(creature, 'body')) {
        const name = `${creature}-body-${pose}`
        const { specks, lightEdge } = await measure(page, name)

        expect.soft(specks, `${name}: motas sueltas`).toBe(0)
        expect
          .soft(lightEdge, `${name}: % de borde claro`)
          .toBeLessThanOrEqual(MAX_LIGHT_EDGE)
      }
    })

    test('las caras no tienen motas', async ({ page }) => {
      for (const face of listLayers(creature, 'face')) {
        const name = `${creature}-face-${face}`
        const { specks } = await measure(page, name)

        expect.soft(specks, `${name}: motas sueltas`).toBe(0)
      }
    })

    test('el barro es solo barro y no se sale del cuerpo', async ({ page }) => {
      for (const pose of listLayers(creature, 'mud')) {
        const name = `${creature}-mud-${pose}`
        const mud = await measure(page, name, `${creature}-body-${pose}`)

        expect
          .soft(mud.specks, `${name}: motas sueltas`)
          .toBeLessThanOrEqual(MAX_MUD_SPECKS)
        expect
          .soft(mud.notBrown, `${name}: % que no es marrón (piel o contorno)`)
          .toBeLessThanOrEqual(MAX_NOT_BROWN)
        expect
          .soft(mud.outside, `${name}: % fuera del cuerpo`)
          .toBeLessThanOrEqual(MAX_MUD_OUTSIDE)
      }
    })

    test('al cambiar de postura no da un salto', async ({ page }) => {
      const standing = await measure(page, `${creature}-body-standing`)
      for (const pose of listLayers(creature, 'body')) {
        const { top, bottom } = await measure(page, `${creature}-body-${pose}`)

        expect
          .soft(Math.abs(bottom - standing.bottom), `${pose}: pies, en %`)
          .toBeLessThanOrEqual(MAX_JUMP)
        // Triste baja la cabeza y dormida se tumba; comiendo sigue de pie.
        if (pose !== 'eating') continue
        expect
          .soft(Math.abs(top - standing.top), `${pose}: cabeza, en %`)
          .toBeLessThanOrEqual(MAX_JUMP)
      }
    })
  })
}
