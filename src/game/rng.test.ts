import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRng } from './rng.ts'
import type { Rng } from './rng.ts'

function roll(rng: Rng, times: number, min = 1, max = 100): number[] {
  return Array.from({ length: times }, () => rng.nextInt(min, max))
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('createRng', () => {
  it('con la misma semilla da siempre los mismos números', () => {
    expect(roll(createRng(2026), 50)).toEqual(roll(createRng(2026), 50))
  })

  it('la serie no cambia nunca, para poder repetir combates antiguos', () => {
    expect(roll(createRng(2026), 8)).toEqual([46, 31, 67, 62, 16, 23, 69, 81])
  })

  it('con otra semilla da otros números, aunque sea la siguiente', () => {
    expect(roll(createRng(1), 50)).not.toEqual(roll(createRng(2), 50))
  })

  it('cada generador va por su cuenta', () => {
    const alone = roll(createRng(7), 10)
    const rng = createRng(7)
    const other = createRng(7)
    const mixed = Array.from({ length: 10 }, () => {
      other.nextInt(1, 100)
      return rng.nextInt(1, 100)
    })

    expect(mixed).toEqual(alone)
  })

  it('no usa el azar ni el reloj del navegador', () => {
    const random = vi.spyOn(Math, 'random')
    const clock = vi.spyOn(Date, 'now')

    roll(createRng(8), 10)

    expect(random).not.toHaveBeenCalled()
    expect(clock).not.toHaveBeenCalled()
  })

  it.each([
    ['cero', 0],
    ['negativa', -5],
    ['la mayor de 32 bits', 2 ** 32 - 1],
    ['una marca de tiempo', Date.UTC(2026, 11, 28)],
  ])('vale como semilla: %s', (_name, seed) => {
    const rolls = roll(createRng(seed), 1000)

    expect(rolls).toEqual(roll(createRng(seed), 1000))
    expect(rolls.every((value) => value >= 1 && value <= 100)).toBe(true)
    expect(new Set(rolls).size).toBeGreaterThan(90)
  })

  it('con semillas seguidas, el primer número también se reparte', () => {
    const start = Date.UTC(2026, 11, 28)
    const counts = new Map<number, number>()
    for (let i = 0; i < 10_000; i++) {
      const first = createRng(start + i).nextInt(1, 10)
      counts.set(first, (counts.get(first) ?? 0) + 1)
    }

    expect(counts.size).toBe(10)
    for (const count of counts.values()) {
      expect(count).toBeGreaterThan(850)
      expect(count).toBeLessThan(1150)
    }
  })

  it.each([1.5, NaN, Infinity])(
    'falla si la semilla no es un entero: %s',
    (seed) => {
      expect(() => createRng(seed)).toThrow(RangeError)
    },
  )
})

describe('nextInt', () => {
  it('da enteros entre el mínimo y el máximo, los dos incluidos', () => {
    const rolls = roll(createRng(3), 1000, 1, 6)

    expect(new Set(rolls)).toEqual(new Set([1, 2, 3, 4, 5, 6]))
  })

  it('reparte por igual', () => {
    const rolls = roll(createRng(4), 60_000, 1, 6)

    for (const side of [1, 2, 3, 4, 5, 6]) {
      const count = rolls.filter((value) => value === side).length
      expect(count).toBeGreaterThan(9_500)
      expect(count).toBeLessThan(10_500)
    }
  })

  it('si el mínimo y el máximo son iguales, da ese número', () => {
    expect(createRng(5).nextInt(4, 4)).toBe(4)
  })

  it('admite negativos y el cero', () => {
    const rolls = roll(createRng(9), 1000, -2, 2)

    expect(new Set(rolls)).toEqual(new Set([-2, -1, 0, 1, 2]))
  })

  it('un porcentaje sale las veces que toca', () => {
    const hits = roll(createRng(10), 10_000).filter((value) => value <= 90)

    expect(hits.length).toBeGreaterThan(8_850)
    expect(hits.length).toBeLessThan(9_150)
  })

  it('no se sale ni en el rango más grande', () => {
    const rolls = roll(createRng(11), 1000, 0, 2 ** 32 - 1)

    expect(rolls.every(Number.isInteger)).toBe(true)
    expect(Math.min(...rolls)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...rolls)).toBeLessThanOrEqual(2 ** 32 - 1)
  })

  it.each([
    ['el mínimo es mayor que el máximo', 6, 1],
    ['el mínimo no es entero', 0.5, 6],
    ['el máximo no es entero', 1, 2.5],
    ['el mínimo no es un número', NaN, 6],
    ['el máximo es infinito', 1, Infinity],
    ['caben más valores de los que puede dar', 0, 2 ** 32],
  ])('falla si %s', (_name, min, max) => {
    expect(() => createRng(6).nextInt(min, max)).toThrow(RangeError)
  })

  it('un rango no válido no gasta ningún número', () => {
    const rng = createRng(12)
    expect(() => rng.nextInt(6, 1)).toThrow(RangeError)

    expect(roll(rng, 5)).toEqual(roll(createRng(12), 5))
  })
})
