import { describe, expect, it } from 'vitest'
import {
  clamp,
  createRandom,
  during,
  easeOutBack,
  lerp,
  smooth,
  spinAround,
  spinForward,
  spinRight,
  STILL,
} from './math.ts'

describe('las cuentas de la intro', () => {
  it('un momento va de 0 a 1, y ni antes ni después se sale', () => {
    expect([0, 2, 3, 4, 9].map((t) => during(t, [2, 4]))).toEqual([
      0, 0, 0.5, 1, 1,
    ])
  })

  it('las curvas empiezan en 0 y acaban en 1', () => {
    for (const curve of [smooth, easeOutBack]) {
      expect(curve(0)).toBeCloseTo(0)
      expect(curve(1)).toBeCloseTo(1)
    }
    expect(lerp(10, 20, 0.5)).toBe(15)
    expect(clamp(-3)).toBe(0)
  })

  it('el azar sale siempre igual y queda entre 0 y 1', () => {
    const [first, second] = [createRandom(93), createRandom(93)]
    const numbers = Array.from({ length: 500 }, first)

    expect(Array.from({ length: 500 }, second)).toEqual(numbers)
    expect(Math.min(...numbers)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...numbers)).toBeLessThan(1)
    expect(new Set(numbers).size).toBeGreaterThan(490)
  })

  it.each([
    ['hacia la derecha', spinRight],
    ['hacia quien mira', spinForward],
    ['sobre sí mismo', spinAround],
  ])('girar %s no deforma, y una vuelta entera lo deja igual', (_, spin) => {
    const turned = spin(0.7, STILL)
    for (const row of [0, 3, 6]) {
      expect(Math.hypot(...turned.slice(row, row + 3))).toBeCloseTo(1)
    }
    spin(Math.PI * 2, STILL).forEach((value, i) =>
      expect(value).toBeCloseTo(STILL[i]),
    )
  })
})
