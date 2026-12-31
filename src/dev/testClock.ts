/**
 * Hora de mentira para la página de pruebas (`?pruebas`): permite ver el juego de
 * día, de tarde o de noche a cualquier hora. No forma parte del juego.
 */
import { getTimeOfDayFromParts } from '../game/timeOfDay.ts'
import type { TimeOfDay, Timestamp } from '../game/types.ts'
import type { SaveRepository } from '../storage/SaveRepository.ts'
import { advanceTime } from './timeTravel.ts'

/** Parámetro de la dirección con el que la página de pruebas abre el juego. */
export const TEST_MOMENT_PARAM = 'momento'

/** Orden en el que el botón pasa de un momento a otro. */
export const TEST_MOMENTS: readonly TimeOfDay[] = ['day', 'afternoon', 'night']

/** El siguiente momento: día, tarde, noche y otra vez día. */
export function getNextMoment(moment: TimeOfDay): TimeOfDay {
  const next = (TEST_MOMENTS.indexOf(moment) + 1) % TEST_MOMENTS.length
  return TEST_MOMENTS[next]
}

export function parseTestMoment(value: string | null): TimeOfDay | null {
  return TEST_MOMENTS.find((moment) => moment === value) ?? null
}

/**
 * Milisegundos que hay que sumar a la hora real para que hoy sea ese momento. Usa
 * la primera hora desde las 12:00 en la que lo es, porque la tarde y la noche
 * empiezan a una hora distinta según la época del año.
 */
export function getClockOffset(moment: TimeOfDay, now: Timestamp): number {
  const target = new Date(now)
  let hour = 12
  while (
    hour < 23 &&
    getTimeOfDayFromParts(target.getMonth() + 1, hour) !== moment
  ) {
    hour += 1
  }
  target.setHours(hour, 0, 0, 0)
  return target.getTime() - now
}

/**
 * La misma partida, vista con el reloj cambiado: al abrirla mueve sus horas lo
 * mismo que el reloj y al guardarla lo deshace. Así no parece que haya pasado el
 * tiempo, y lo guardado lleva siempre la hora real.
 */
export function createOffsetRepository(
  repository: SaveRepository,
  offset: number,
): SaveRepository {
  return {
    load: async () => advanceTime(await repository.load(), -offset),
    save: (data) => repository.save(advanceTime(data, offset)),
    subscribe: (onChange) => repository.subscribe(onChange),
  }
}
