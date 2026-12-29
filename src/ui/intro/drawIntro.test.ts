import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import manifestText from '../../../public/manifest.webmanifest?raw'
import { createIntro, INTRO_SKY_COLOR, TIMES } from './drawIntro.ts'

const manifest = JSON.parse(manifestText) as { background_color: string }

/** Lo que se ha pedido dibujar, y los números que no valen (`NaN` o infinito). */
let calls = 0
let badNumbers: string[] = []

/** Un lienzo de mentira: no dibuja, pero mira que las cuentas salgan bien. */
function createContext(): unknown {
  return new Proxy(
    {},
    {
      get(_, name) {
        return (...args: unknown[]) => {
          calls += 1
          const numbers = args.filter((arg) => typeof arg === 'number')
          if (!numbers.every(Number.isFinite)) badNumbers.push(String(name))
          return { addColorStop: () => {} }
        }
      },
      set: () => true,
    },
  )
}

function createCanvas(width: number, height: number) {
  const context = createContext()
  return {
    clientWidth: width,
    clientHeight: height,
    width: 0,
    height: 0,
    getContext: () => context,
  }
}

const images = {
  shellTop: {} as CanvasImageSource,
  shellBottom: {} as CanvasImageSource,
  inside: {} as CanvasImageSource,
  eyes: {} as CanvasImageSource,
}

function open(canvas: ReturnType<typeof createCanvas>) {
  return createIntro(canvas as unknown as HTMLCanvasElement, images)
}

beforeEach(() => {
  calls = 0
  badNumbers = []
  vi.stubGlobal('window', { devicePixelRatio: 3 })
  vi.stubGlobal(
    'Path2D',
    class {
      moveTo() {}
      quadraticCurveTo() {}
      closePath() {}
    },
  )
  vi.stubGlobal('document', {
    createElement: () => createCanvas(0, 0),
    createElementNS: () => ({
      setAttribute: () => {},
      getTotalLength: () => 100,
      getPointAtLength: (at: number) => ({
        x: 512 + 60 * Math.cos(at),
        y: 600 + 60 * Math.sin(at),
      }),
    }),
  })
})

afterEach(() => vi.unstubAllGlobals())

describe('el dibujo de la intro', () => {
  it('empieza con el azul de la pantalla de carga', () => {
    expect(INTRO_SKY_COLOR).toBe(manifest.background_color)
  })

  it.each([
    [320, 568],
    [375, 667],
    [440, 763],
    [440, 1000],
    [448, 300],
  ])('en %s × %s dibuja todos los momentos', (width, height) => {
    const intro = open(createCanvas(width, height))

    for (let t = 0; t <= 14; t += 0.1) {
      calls = 0
      intro.draw(t)
      expect(calls, `Segundo ${t}`).toBeGreaterThan(100)
    }
    expect(badNumbers).toEqual([])
  })

  it('no hace un dibujo más grande de lo que se nota', () => {
    const canvas = createCanvas(440, 956)
    open(canvas)

    expect([canvas.width, canvas.height]).toEqual([1100, 2390])
  })

  // Al entrar en el juego se quita de la página y mide 0: se quedaba colgado.
  it('si no ocupa nada, no hace nada, y sigue al volver a verse', () => {
    const canvas = createCanvas(0, 0)
    const intro = open(canvas)
    calls = 0
    intro.draw(1)
    expect(calls).toBe(0)

    Object.assign(canvas, { clientWidth: 375, clientHeight: 667 })
    intro.resize()
    intro.draw(1)
    expect(calls).toBeGreaterThan(100)

    Object.assign(canvas, { clientWidth: 0, clientHeight: 0 })
    intro.resize()
    expect(canvas.width).toBeGreaterThan(0)
  })

  it('solo prepara la escena otra vez si cambia el tamaño', () => {
    const canvas = createCanvas(375, 667)
    const intro = open(canvas)
    calls = 0
    intro.resize()
    expect(calls).toBe(0)

    canvas.clientHeight = 740
    intro.resize()
    expect(calls).toBeGreaterThan(100)
  })

  it('cada cosa pasa después de la anterior', () => {
    const starts = [
      TIMES.cameraDown,
      TIMES.gust,
      TIMES.roll,
      TIMES.stand,
      TIMES.crack,
      TIMES.light,
      TIMES.open,
      TIMES.eyes,
      [TIMES.title],
      TIMES.blink,
      [TIMES.end],
    ].map(([start]) => start)

    expect(starts).toEqual([...starts].sort((a, b) => a - b))
  })
})
