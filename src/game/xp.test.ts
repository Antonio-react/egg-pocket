import { describe, expect, it } from 'vitest'
import {
  MAX_LEVEL,
  addXp,
  calculateXpGain,
  getWellbeingMultiplier,
  getXpToNextLevel,
} from './xp.ts'
import type { Needs } from './types.ts'

function makeNeeds(needs: Partial<Needs> = {}): Needs {
  return { satiety: 80, hygiene: 80, happiness: 80, ...needs }
}

describe('getXpToNextLevel', () => {
  it.each([
    [1, 108],
    [2, 116],
    [16, 228],
    [50, 500],
    [99, 892],
  ])('pasar del nivel %i al siguiente cuesta %i', (level, cost) => {
    expect(getXpToNextLevel(level)).toBe(cost)
  })

  it('en el nivel 100 ya no hay siguiente', () => {
    expect(MAX_LEVEL).toBe(100)
    expect(getXpToNextLevel(100)).toBeNull()
  })

  it.each([0, -1, 2.5, NaN, Infinity])('falla con el nivel %d', (level) => {
    expect(() => getXpToNextLevel(level)).toThrow(RangeError)
  })

  it('llegar al nivel 5 cuesta 480 y al 100, 49.500', () => {
    const getTotal = (target: number) =>
      Array.from(
        { length: target - 1 },
        (_, index) => getXpToNextLevel(index + 1) ?? 0,
      ).reduce((total, cost) => total + cost, 0)

    expect(getTotal(5)).toBe(480)
    expect(getTotal(100)).toBe(49_500)
  })
})

describe('getWellbeingMultiplier', () => {
  it('da ×1,5 con las tres por encima de 70, sin contar el 70 justo', () => {
    const all71 = makeNeeds({ satiety: 71, hygiene: 71 })

    expect(getWellbeingMultiplier(all71, 71)).toBe(1.5)
    expect(getWellbeingMultiplier({ ...all71, satiety: 70 }, 71)).toBe(1)
    expect(getWellbeingMultiplier({ ...all71, hygiene: 70 }, 71)).toBe(1)
    expect(getWellbeingMultiplier(all71, 70)).toBe(1)
  })

  it('da ×0 si termina con la felicidad por debajo de 25, sin contar el 25', () => {
    expect(getWellbeingMultiplier(makeNeeds(), 24)).toBe(0)
    expect(getWellbeingMultiplier(makeNeeds(), 25)).toBe(1)
  })

  it('cuenta la felicidad del final, con lo que anima la partida', () => {
    // Empieza en 24 y la partida suma 15: antes daba ×0 y nunca se ganaba nada (#18).
    expect(getWellbeingMultiplier(makeNeeds({ happiness: 24 }), 24 + 15)).toBe(
      1,
    )
    expect(getWellbeingMultiplier(makeNeeds({ happiness: 60 }), 60 + 15)).toBe(
      1.5,
    )
  })
})

describe('calculateXpGain', () => {
  it.each([
    [30, 1, false, 30],
    [30, 1, true, 60],
    [30, 1.5, false, 45],
    [30, 1.5, true, 90],
    [30, 0, true, 0],
    [0, 1.5, true, 0],
  ] as const)(
    '%i puntos con ×%d y doble %s son %i',
    (points, multiplier, isDouble, expected) => {
      expect(calculateXpGain(points, multiplier, isDouble)).toBe(expected)
    },
  )

  it('redondea el medio punto hacia arriba', () => {
    expect(calculateXpGain(25, 1.5, false)).toBe(38)
    expect(calculateXpGain(21, 1.5, false)).toBe(32)
  })

  it('aplica el doble antes de redondear', () => {
    expect(calculateXpGain(25, 1.5, true)).toBe(75)
  })

  it('con cualquier partida da un entero', () => {
    for (let points = 10; points <= 70; points++) {
      expect(Number.isInteger(calculateXpGain(points, 1.5, false))).toBe(true)
    }
  })

  it.each([-1, 2.5, NaN, Infinity])('falla con %d puntos', (points) => {
    expect(() => calculateXpGain(points, 1, false)).toThrow(RangeError)
  })
})

describe('addXp', () => {
  it('suma sin subir si no llega', () => {
    expect(addXp({ level: 1, xp: 50 }, 57)).toEqual({ level: 1, xp: 107 })
  })

  it('sube al llegar justo, y la barra empieza en 0', () => {
    expect(addXp({ level: 1, xp: 50 }, 58)).toEqual({ level: 2, xp: 0 })
  })

  it('lo que sobra pasa al nivel siguiente', () => {
    expect(addXp({ level: 1, xp: 98 }, 38)).toEqual({ level: 2, xp: 28 })
  })

  it('puede subir varios niveles de una vez', () => {
    // 108 + 116 + 124 = 348 hasta el nivel 4
    expect(addXp({ level: 1, xp: 0 }, 350)).toEqual({ level: 4, xp: 2 })
  })

  it('sin puntos no cambia nada', () => {
    expect(addXp({ level: 7, xp: 12 }, 0)).toEqual({ level: 7, xp: 12 })
  })

  it('del 99 pasa al 100 y no guarda lo que sobra', () => {
    expect(addXp({ level: 99, xp: 870 }, 10)).toEqual({ level: 99, xp: 880 })
    expect(addXp({ level: 99, xp: 870 }, 22)).toEqual({ level: 100, xp: 0 })
    expect(addXp({ level: 99, xp: 870 }, 38)).toEqual({ level: 100, xp: 0 })
  })

  it('en el nivel 100 ya no suma', () => {
    expect(addXp({ level: 100, xp: 0 }, 210)).toEqual({ level: 100, xp: 0 })
  })

  it('da igual ganarla de golpe que poco a poco', () => {
    let progress = { level: 1, xp: 0 }
    for (let i = 0; i < 500; i++) {
      progress = addXp(progress, 45)
    }

    expect(progress).toEqual(addXp({ level: 1, xp: 0 }, 500 * 45))
  })

  it('no modifica lo que recibe', () => {
    const progress = Object.freeze({ level: 1, xp: 100 })

    expect(addXp(progress, 50)).toEqual({ level: 2, xp: 42 })
    expect(progress).toEqual({ level: 1, xp: 100 })
  })

  it.each([0, -1, 2.5, NaN])('falla si parte del nivel %d', (level) => {
    expect(() => addXp({ level, xp: 0 }, 30)).toThrow(RangeError)
  })

  it.each([-1, 2.5, NaN, Infinity])('falla al sumar %d', (gain) => {
    expect(() => addXp({ level: 1, xp: 0 }, gain)).toThrow(RangeError)
  })
})
