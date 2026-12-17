import { getCurrentNeeds, getLowNeeds } from './needs.ts'
import type { Creature, Needs, Timestamp } from './types.ts'

/** Lo que dice Oak de cada necesidad baja. */
const LOW_NEED_TEXT: Readonly<Record<keyof Needs, string>> = {
  satiety: 'tiene hambre',
  hygiene: 'necesita un baño',
  happiness: 'te ha echado de menos',
}

/** Une las necesidades bajas en una frase: «tiene hambre y necesita un baño». */
export function describeLowNeeds(lowNeeds: (keyof Needs)[]): string {
  const texts = lowNeeds.map((need) => LOW_NEED_TEXT[need])

  if (texts.length === 0) {
    return ''
  }

  if (texts.length === 1) {
    return texts[0]
  }

  const last = texts[texts.length - 1]
  const others = texts.slice(0, -1).join(', ')
  return `${others} y ${last}`
}

/** Devuelve lo que dice Oak al volver, según cómo esté el huevo o la criatura. */
export function getGreetingMessage(
  playerName: string,
  creature: Creature,
  now: Timestamp,
): string {
  const hello = `¡Hola, ${playerName}!`

  if (creature.egg !== null) {
    return `${hello} ¡Corre, el huevo se está abriendo!`
  }

  const lowNeeds = getLowNeeds(getCurrentNeeds(creature.needs, now))

  if (lowNeeds.length === 0) {
    return `${hello} ${creature.nickname} está muy bien. ¡Se nota que lo cuidas!`
  }

  return `${hello} ${creature.nickname} ${describeLowNeeds(lowNeeds)}.`
}
