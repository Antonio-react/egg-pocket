import { describe, expect, it } from 'vitest'
import {
  NIGHT_WAKE_TIMEOUT_MS,
  TIME_OF_DAY_SCHEDULE,
  getTimeOfDay,
  getTimeOfDayFromParts,
  isNightTime,
} from './timeOfDay.ts'

function localTimestamp(month: number, hour: number, minute = 0): number {
  return new Date(2026, month - 1, 15, hour, minute, 0, 0).getTime()
}

describe('timeOfDay', () => {
  it('mantiene el tiempo de espera nocturno de 5 minutos', () => {
    expect(NIGHT_WAKE_TIMEOUT_MS).toBe(5 * 60 * 1000)
  })

  it('cubre los 12 meses en la tabla estacional de horarios', () => {
    const months = Object.values(TIME_OF_DAY_SCHEDULE).flatMap(
      (season) => season.months,
    )
    expect(months.slice().sort((a, b) => a - b)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ])
  })

  it.each([11, 12, 1, 2])(
    'aplica horario de invierno en el mes %i (día 8-16, tarde 17-18, noche 19-7)',
    (month) => {
      expect(getTimeOfDayFromParts(month, 7)).toBe('night')
      expect(getTimeOfDayFromParts(month, 8)).toBe('day')
      expect(getTimeOfDayFromParts(month, 16)).toBe('day')
      expect(getTimeOfDayFromParts(month, 17)).toBe('afternoon')
      expect(getTimeOfDayFromParts(month, 18)).toBe('afternoon')
      expect(getTimeOfDayFromParts(month, 19)).toBe('night')
      expect(getTimeOfDayFromParts(month, 23)).toBe('night')
      expect(getTimeOfDayFromParts(month, 0)).toBe('night')
    },
  )

  it.each([3, 4, 9, 10])(
    'aplica horario de primavera/otoño en el mes %i (día 8-18, tarde 19-20, noche 21-7)',
    (month) => {
      expect(getTimeOfDayFromParts(month, 7)).toBe('night')
      expect(getTimeOfDayFromParts(month, 8)).toBe('day')
      expect(getTimeOfDayFromParts(month, 18)).toBe('day')
      expect(getTimeOfDayFromParts(month, 19)).toBe('afternoon')
      expect(getTimeOfDayFromParts(month, 20)).toBe('afternoon')
      expect(getTimeOfDayFromParts(month, 21)).toBe('night')
      expect(getTimeOfDayFromParts(month, 2)).toBe('night')
    },
  )

  it.each([5, 6, 7, 8])(
    'aplica horario de verano en el mes %i (día 7-19, tarde 20-21, noche 22-6)',
    (month) => {
      expect(getTimeOfDayFromParts(month, 6)).toBe('night')
      expect(getTimeOfDayFromParts(month, 7)).toBe('day')
      expect(getTimeOfDayFromParts(month, 19)).toBe('day')
      expect(getTimeOfDayFromParts(month, 20)).toBe('afternoon')
      expect(getTimeOfDayFromParts(month, 21)).toBe('afternoon')
      expect(getTimeOfDayFromParts(month, 22)).toBe('night')
      expect(getTimeOfDayFromParts(month, 4)).toBe('night')
    },
  )

  it('calcula el momento del día a partir de una marca de tiempo local', () => {
    expect(getTimeOfDay(localTimestamp(1, 7, 59))).toBe('night')
    expect(getTimeOfDay(localTimestamp(1, 8, 0))).toBe('day')
    expect(getTimeOfDay(localTimestamp(1, 16, 59))).toBe('day')
    expect(getTimeOfDay(localTimestamp(1, 17, 0))).toBe('afternoon')
    expect(getTimeOfDay(localTimestamp(1, 18, 59))).toBe('afternoon')
    expect(getTimeOfDay(localTimestamp(1, 19, 0))).toBe('night')

    expect(getTimeOfDay(localTimestamp(7, 6, 59))).toBe('night')
    expect(getTimeOfDay(localTimestamp(7, 7, 0))).toBe('day')
    expect(getTimeOfDay(localTimestamp(7, 19, 59))).toBe('day')
    expect(getTimeOfDay(localTimestamp(7, 20, 0))).toBe('afternoon')
    expect(getTimeOfDay(localTimestamp(7, 21, 59))).toBe('afternoon')
    expect(getTimeOfDay(localTimestamp(7, 22, 0))).toBe('night')
  })

  it('indica con isNightTime si corresponde dormir por hora nocturna', () => {
    expect(isNightTime(localTimestamp(4, 20, 59))).toBe(false)
    expect(isNightTime(localTimestamp(4, 21, 0))).toBe(true)
    expect(isNightTime(localTimestamp(4, 7, 59))).toBe(true)
    expect(isNightTime(localTimestamp(4, 8, 0))).toBe(false)
  })
})
