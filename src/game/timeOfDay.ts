import type { TimeOfDay, Timestamp } from './types.ts'

/** Tiempo sin tocar nada tras despertar de noche antes de volver a dormirse (5 min). */
export const NIGHT_WAKE_TIMEOUT_MS = 5 * 60 * 1000

interface SeasonSchedule {
  readonly months: readonly number[]
  readonly dayStartHour: number
  readonly afternoonStartHour: number
  readonly nightStartHour: number
}

/**
 * Horarios aproximados para España por época del año:
 * - Invierno (nov–feb): día 8:00–16:59, tarde 17:00–18:59, noche 19:00–7:59
 * - Primavera y otoño (mar, abr, sep, oct): día 8:00–18:59, tarde 19:00–20:59, noche 21:00–7:59
 * - Verano (may–ago): día 7:00–19:59, tarde 20:00–21:59, noche 22:00–6:59
 */
export const TIME_OF_DAY_SCHEDULE: Readonly<{
  winter: SeasonSchedule
  springAutumn: SeasonSchedule
  summer: SeasonSchedule
}> = {
  winter: {
    months: [11, 12, 1, 2],
    dayStartHour: 8,
    afternoonStartHour: 17,
    nightStartHour: 19,
  },
  springAutumn: {
    months: [3, 4, 9, 10],
    dayStartHour: 8,
    afternoonStartHour: 19,
    nightStartHour: 21,
  },
  summer: {
    months: [5, 6, 7, 8],
    dayStartHour: 7,
    afternoonStartHour: 20,
    nightStartHour: 22,
  },
}

const SCHEDULE_BY_MONTH: ReadonlyMap<number, SeasonSchedule> = new Map(
  Object.values(TIME_OF_DAY_SCHEDULE).flatMap((schedule) =>
    schedule.months.map((month) => [month, schedule] as const),
  ),
)

/**
 * Calcula el momento del día a partir del mes (1–12) y la hora local (0–23).
 */
export function getTimeOfDayFromParts(month: number, hour: number): TimeOfDay {
  const schedule =
    SCHEDULE_BY_MONTH.get(month) ?? TIME_OF_DAY_SCHEDULE.springAutumn

  if (hour >= schedule.dayStartHour && hour < schedule.afternoonStartHour) {
    return 'day'
  }
  if (hour >= schedule.afternoonStartHour && hour < schedule.nightStartHour) {
    return 'afternoon'
  }
  return 'night'
}

/** Calcula si en el instante `now` es de día, tarde o noche según la hora local del dispositivo. */
export function getTimeOfDay(now: Timestamp): TimeOfDay {
  const date = new Date(now)
  return getTimeOfDayFromParts(date.getMonth() + 1, date.getHours())
}

/** Indica si en el instante `now` corresponde horario nocturno. */
export function isNightTime(now: Timestamp): boolean {
  return getTimeOfDay(now) === 'night'
}
