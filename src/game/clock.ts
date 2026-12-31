import { getTimeUntilHatchMs, HATCH_DURATION_MS } from './egg.ts'
import type {
  Creature,
  EggState,
  EnergyState,
  NeedsState,
  SaveData,
  Timestamp,
} from './types.ts'

/**
 * Corrige las horas guardadas que todavía no han llegado. Pasa si el móvil tenía la
 * hora adelantada y luego se arregla: hasta alcanzarlas, mimar tendría una espera de
 * horas, el huevo no nacería, la energía no se recargaría y las barras no bajarían.
 * Lo que «aún no ha pasado» se cuenta como si acabara de pasar en `now`.
 * Si todas las horas están bien, devuelve la misma partida (no una copia).
 */
export function fixFutureTimes(save: SaveData, now: Timestamp): SaveData {
  const lastVisitAt = fixTime(save.lastVisitAt, now)
  const creature = save.creature && fixCreature(save.creature, now)

  return lastVisitAt === save.lastVisitAt && creature === save.creature
    ? save
    : { ...save, lastVisitAt, creature }
}

function fixTime<T extends Timestamp | null>(
  time: T,
  now: Timestamp,
): T | Timestamp {
  return time !== null && time > now ? now : time
}

function fixCreature(creature: Creature, now: Timestamp): Creature {
  const egg = creature.egg && fixEgg(creature.egg, now)
  const needs = fixNeeds(creature.needs, now)
  const energy = fixEnergy(creature.energy, now)

  return egg === creature.egg &&
    needs === creature.needs &&
    energy === creature.energy
    ? creature
    : { ...creature, egg, needs, energy }
}

/** Un huevo nunca tarda más que uno recién puesto: lo que sobre se quita. */
function fixEgg(egg: EggState, now: Timestamp): EggState {
  const lastWarmedAt = fixTime(egg.lastWarmedAt, now)
  const extraMs = Math.max(
    0,
    getTimeUntilHatchMs({ ...egg, lastWarmedAt }, now) - HATCH_DURATION_MS,
  )

  return lastWarmedAt === egg.lastWarmedAt && extraMs === 0
    ? egg
    : { hatchAt: egg.hatchAt - extraMs, lastWarmedAt }
}

function fixNeeds(needs: NeedsState, now: Timestamp): NeedsState {
  const fixed: NeedsState = {
    ...needs,
    satietyUpdatedAt: fixTime(needs.satietyUpdatedAt, now),
    hygieneUpdatedAt: fixTime(needs.hygieneUpdatedAt, now),
    happinessUpdatedAt: fixTime(needs.happinessUpdatedAt, now),
    lastPettedAt: fixTime(needs.lastPettedAt, now),
  }

  return fixed.satietyUpdatedAt === needs.satietyUpdatedAt &&
    fixed.hygieneUpdatedAt === needs.hygieneUpdatedAt &&
    fixed.happinessUpdatedAt === needs.happinessUpdatedAt &&
    fixed.lastPettedAt === needs.lastPettedAt
    ? needs
    : fixed
}

function fixEnergy(energy: EnergyState, now: Timestamp): EnergyState {
  const updatedAt = fixTime(energy.updatedAt, now)
  return updatedAt === energy.updatedAt ? energy : { ...energy, updatedAt }
}
