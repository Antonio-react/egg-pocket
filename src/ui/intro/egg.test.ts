import { describe, expect, it } from 'vitest'
import {
  createRoll,
  DIP,
  FALLEN,
  LEAN,
  meadowAt,
  pathAt,
  rimPoint,
  support,
} from './egg.ts'
import { spinRight, STILL } from './math.ts'

/** Del móvil más pequeño al más grande: ancho, alto y lo que mide el huevo al final. */
const SCREENS = [
  [320, 568],
  [375, 667],
  [440, 763],
  [440, 1000],
].map(([W, H]) => ({ W, H, eggWidth: Math.min(W * 0.6, H * 0.32) }))

const MOMENTS = Array.from({ length: 101 }, (_, i) => i / 100)

describe('el huevo baja por la colina', () => {
  it.each(SCREENS)(
    'en $W × $H se acerca: cada vez es más grande y va hacia la derecha',
    ({ W, H, eggWidth }) => {
      const path = MOMENTS.map((p) => pathAt(p, W, H, eggWidth))

      for (let i = 1; i < path.length; i++) {
        expect(path[i].size).toBeGreaterThanOrEqual(path[i - 1].size - 0.01)
        expect(path[i].x).toBeGreaterThanOrEqual(path[i - 1].x - 0.01)
      }
      expect(path[0].size).toBeCloseTo(eggWidth * 0.28)
      expect(path[100].size).toBeCloseTo(eggWidth)
    },
  )

  it.each(SCREENS)(
    'en $W × $H llega al suelo sin saltos',
    ({ W, H, eggWidth }) => {
      const path = MOMENTS.map((p) => pathAt(p, W, H, eggWidth))

      expect(path[100].y).toBeCloseTo(H * 0.755)
      for (let i = 1; i < path.length; i++) {
        const step = Math.hypot(
          path[i].x - path[i - 1].x,
          path[i].y - path[i - 1].y,
        )
        expect(step).toBeLessThan(W * 0.03)
      }
    },
  )

  it.each(SCREENS)(
    'en $W × $H se esconde detrás de la colina pequeña y se nota que la sube',
    ({ W, H, eggWidth }) => {
      const [arrives, low, top] = [DIP.from, DIP.low, DIP.to].map((p) => {
        const egg = pathAt(p, W, H, eggWidth)
        return { ...egg, hidden: egg.y - meadowAt(egg.x, W, H, eggWidth) }
      })

      // Empieza a hundirse al llegar a la colina, no antes.
      expect(Math.abs(arrives.hidden)).toBeLessThan(arrives.size * 0.1)
      expect(low.hidden).toBeGreaterThan(low.size * 0.35)
      expect(top.hidden).toBeLessThan(top.size * 0.05)
      expect(low.y - top.y).toBeGreaterThan(W * 0.12)
    },
  )
})

describe('el huevo rueda', () => {
  const roll = createRoll()

  it('empieza de pie, inclinado por el viento, y acaba tumbado', () => {
    const [first, last] = [roll[0], roll[roll.length - 1]]

    expect(first[1]).toBeCloseTo(-Math.sin(LEAN), 2)
    expect(first[4]).toBeCloseTo(Math.cos(LEAN), 2)
    spinRight(FALLEN, STILL).forEach((value, i) =>
      expect(last[i]).toBeCloseTo(value),
    )
  })

  it('no se deforma ni da tirones', () => {
    for (const [i, turn] of roll.entries()) {
      for (const row of [0, 3, 6]) {
        expect(Math.hypot(...turn.slice(row, row + 3))).toBeCloseTo(1, 3)
      }
      if (i === 0) continue
      const change = turn.map((value, n) => Math.abs(value - roll[i - 1][n]))
      expect(Math.max(...change)).toBeLessThan(0.2)
    }
  })

  // Se calcula de dos formas: si no dieran lo mismo, daría un salto al rajarse.
  it.each([-0.9, -0.3, 0, 0.3, 0.9])(
    'se apoya en el suelo a la misma altura rodando y ya de pie (giro: %s)',
    (angle) => {
      const rolling = rimPoint(spinRight(angle, STILL), 0, 1).far

      expect(Math.abs(rolling - support(angle))).toBeLessThan(2)
    },
  )
})
