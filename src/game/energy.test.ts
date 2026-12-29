import { describe, expect, it } from 'vitest'
import {
  ENERGY_RECHARGE_MS,
  MAX_ENERGY,
  getCurrentEnergy,
  getNextEnergyRemainingMs,
  spendEnergy,
} from './energy.ts'
import { isSleepTime } from './sleep.ts'
import type { EnergyState } from './types.ts'

const MINUTE_MS = 60 * 1000
const HOUR_MS = 60 * MINUTE_MS
const NOW = new Date(2026, 5, 15, 12).getTime()

function makeEnergy(current: number, updatedAt = NOW): EnergyState {
  return { current, updatedAt }
}

describe('números del diseño', () => {
  it('el máximo es 5 y recupera 1 cada 2 horas', () => {
    expect(MAX_ENERGY).toBe(5)
    expect(ENERGY_RECHARGE_MS).toBe(2 * HOUR_MS)
  })
})

describe('getCurrentEnergy', () => {
  it('no recupera nada hasta cumplir las 2 horas justas', () => {
    const state = makeEnergy(2)

    expect(getCurrentEnergy(state, NOW)).toBe(2)
    expect(getCurrentEnergy(state, NOW + ENERGY_RECHARGE_MS - 1)).toBe(2)
    expect(getCurrentEnergy(state, NOW + ENERGY_RECHARGE_MS)).toBe(3)
  })

  it.each([
    [0, 0],
    [2, 1],
    [4, 2],
    [6, 3],
    [8, 4],
    [10, 5],
  ])('desde 0, a las %i horas tiene %i', (hours, expected) => {
    expect(getCurrentEnergy(makeEnergy(0), NOW + hours * HOUR_MS)).toBe(
      expected,
    )
  })

  it('no pasa de 5 aunque se tarde un año en volver', () => {
    const nextYear = NOW + 365 * 24 * HOUR_MS

    expect(getCurrentEnergy(makeEnergy(0), nextYear)).toBe(5)
    expect(getCurrentEnergy(makeEnergy(5), nextYear)).toBe(5)
  })

  it('de noche recupera al mismo ritmo, también al cruzar la medianoche', () => {
    const night = new Date(2026, 5, 15, 23).getTime()

    expect(getCurrentEnergy(makeEnergy(1, night), night + 4 * HOUR_MS)).toBe(3)
  })

  it('no cambia si el reloj del móvil va por detrás de lo guardado', () => {
    expect(getCurrentEnergy(makeEnergy(3), NOW - 10 * HOUR_MS)).toBe(3)
  })

  it.each([
    [-2, 0],
    [9, 5],
    [2.7, 2],
  ])('un valor guardado de %d se lee como %i', (saved, expected) => {
    expect(getCurrentEnergy(makeEnergy(saved), NOW)).toBe(expected)
  })
})

describe('spendEnergy', () => {
  it('gasta 1', () => {
    expect(spendEnergy(makeEnergy(3), NOW)).toEqual(makeEnergy(2))
  })

  it('con el máximo, las 2 horas empiezan a contar al gastar', () => {
    const later = NOW + 7 * HOUR_MS
    const spent = spendEnergy(makeEnergy(5), later)

    expect(spent).toEqual(makeEnergy(4, later))
    expect(getCurrentEnergy(spent, later + ENERGY_RECHARGE_MS - 1)).toBe(4)
    expect(getCurrentEnergy(spent, later + ENERGY_RECHARGE_MS)).toBe(5)
  })

  it('si ya se había llenado sola, también empiezan a contar al gastar', () => {
    const later = NOW + 15 * HOUR_MS

    expect(spendEnergy(makeEnergy(0), later)).toEqual(makeEnergy(4, later))
  })

  it('sin estar al máximo, no pierde el rato que ya llevaba', () => {
    const later = NOW + 3 * HOUR_MS
    const spent = spendEnergy(makeEnergy(2), later)

    // A las 2 h ha recuperado 1 (3) y gasta 1 (2): le queda 1 h para la siguiente.
    expect(spent).toEqual(makeEnergy(2, NOW + 2 * HOUR_MS))
    expect(getCurrentEnergy(spent, NOW + 4 * HOUR_MS)).toBe(3)
  })

  it('sin energía no cambia nada, ni reinicia la espera', () => {
    const state = makeEnergy(0)

    expect(spendEnergy(state, NOW + HOUR_MS)).toBe(state)
  })

  it('con 0 guardado, puede gastar la que ha recuperado', () => {
    expect(spendEnergy(makeEnergy(0), NOW + 2.5 * HOUR_MS)).toEqual(
      makeEnergy(0, NOW + 2 * HOUR_MS),
    )
  })

  it('5 seguidas la dejan a 0, y la sexta no se puede', () => {
    let state = makeEnergy(5)
    const left = Array.from({ length: 6 }, () => {
      state = spendEnergy(state, NOW)
      return state.current
    })

    expect(left).toEqual([4, 3, 2, 1, 0, 0])
    expect(getCurrentEnergy(state, NOW + 10 * HOUR_MS)).toBe(5)
  })

  it('jugar a ratos nunca da más de lo que toca', () => {
    let state = makeEnergy(5)
    let played = 0
    for (let minutes = 0; minutes <= 24 * 60; minutes += 7) {
      const next = spendEnergy(state, NOW + minutes * MINUTE_MS)
      if (next !== state) played++
      state = next
    }

    // Las 5 del principio y 11 recuperadas: la 12.ª llega a las 24 h, después del último toque.
    expect(played).toBe(5 + 11)
  })

  it('con el reloj atrasado gasta, pero no adelanta la recarga', () => {
    const earlier = NOW - 10 * HOUR_MS

    expect(spendEnergy(makeEnergy(5), earlier)).toEqual(makeEnergy(4))
    expect(spendEnergy(makeEnergy(3), earlier)).toEqual(makeEnergy(2))
  })

  it('no modifica el estado que recibe', () => {
    const state = Object.freeze(makeEnergy(5))

    expect(spendEnergy(state, NOW)).not.toBe(state)
    expect(state).toEqual(makeEnergy(5))
  })
})

describe('getNextEnergyRemainingMs', () => {
  it('dice lo que falta para la siguiente', () => {
    const state = makeEnergy(3)

    expect(getNextEnergyRemainingMs(state, NOW)).toBe(2 * HOUR_MS)
    expect(getNextEnergyRemainingMs(state, NOW + 50 * MINUTE_MS)).toBe(
      70 * MINUTE_MS,
    )
  })

  it('al recuperar una, vuelve a contar 2 horas', () => {
    expect(
      getNextEnergyRemainingMs(makeEnergy(3), NOW + ENERGY_RECHARGE_MS),
    ).toBe(ENERGY_RECHARGE_MS)
  })

  it('si el reloj del móvil se atrasa, cuenta desde la hora guardada', () => {
    expect(getNextEnergyRemainingMs(makeEnergy(3), NOW - HOUR_MS)).toBe(
      3 * HOUR_MS,
    )
  })

  it('con el máximo no falta nada, guardado o recuperado', () => {
    expect(getNextEnergyRemainingMs(makeEnergy(5), NOW)).toBeNull()
    expect(
      getNextEnergyRemainingMs(makeEnergy(4), NOW + ENERGY_RECHARGE_MS),
    ).toBeNull()
  })
})

describe('cansancio', () => {
  it('sin energía duerme aunque sea de día, y se le pasa al recuperar una', () => {
    const state = spendEnergy(makeEnergy(1), NOW)
    const almost = NOW + ENERGY_RECHARGE_MS - 1
    const recovered = NOW + ENERGY_RECHARGE_MS

    expect(isSleepTime(NOW, getCurrentEnergy(state, NOW))).toBe(true)
    expect(isSleepTime(almost, getCurrentEnergy(state, almost))).toBe(true)
    expect(isSleepTime(recovered, getCurrentEnergy(state, recovered))).toBe(
      false,
    )
  })
})
