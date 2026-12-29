/**
 * Herramientas de la página de pruebas (`?pruebas`): cambian la partida guardada
 * para ver en un momento lo que en el juego tarda horas. No forman parte del juego.
 */
import { getSpeciesStage } from '../game/data/species.ts'
import type { Creature, SaveData, Stage, Timestamp } from '../game/types.ts'

function shift(time: Timestamp, ms: number): Timestamp {
  return time - ms
}

function shiftOrNull(time: Timestamp | null, ms: number): Timestamp | null {
  return time === null ? null : time - ms
}

function advanceCreature(creature: Creature, ms: number): Creature {
  return {
    ...creature,
    egg:
      creature.egg === null
        ? null
        : {
            hatchAt: shift(creature.egg.hatchAt, ms),
            lastWarmedAt: shiftOrNull(creature.egg.lastWarmedAt, ms),
          },
    needs: {
      ...creature.needs,
      satietyUpdatedAt: shift(creature.needs.satietyUpdatedAt, ms),
      hygieneUpdatedAt: shift(creature.needs.hygieneUpdatedAt, ms),
      happinessUpdatedAt: shift(creature.needs.happinessUpdatedAt, ms),
      lastPettedAt: shiftOrNull(creature.needs.lastPettedAt, ms),
    },
    energy: {
      ...creature.energy,
      updatedAt: shift(creature.energy.updatedAt, ms),
    },
  }
}

/**
 * Hace como si hubieran pasado `ms` milisegundos: mueve hacia atrás todas las
 * horas guardadas. Como el juego lo calcula todo al leer, al abrirlo de nuevo
 * se ve tal cual estaría ese rato después.
 */
export function advanceTime(save: SaveData, ms: number): SaveData {
  return {
    ...save,
    lastVisitAt: shiftOrNull(save.lastVisitAt, ms),
    creature:
      save.creature === null ? null : advanceCreature(save.creature, ms),
  }
}

/** Deja «Mimar» disponible al momento, sin esperar sus 30 minutos. */
export function clearPetCooldown(save: SaveData): SaveData {
  if (save.creature === null) {
    return save
  }

  return {
    ...save,
    creature: {
      ...save.creature,
      needs: { ...save.creature.needs, lastPettedAt: null },
    },
  }
}

/** Alterna la fase de la criatura entre 1 (bebé) y 2 (juvenil) para probar evoluciones. */
export function toggleTestStage(save: SaveData): SaveData {
  if (save.creature === null) {
    return save
  }

  const nextStage: Stage = save.creature.stage === 2 ? 1 : 2
  const previousDefault = getSpeciesStage(
    save.creature.speciesId,
    save.creature.stage,
  ).name
  const nextDefault = getSpeciesStage(save.creature.speciesId, nextStage).name

  return {
    ...save,
    creature: {
      ...save.creature,
      stage: nextStage,
      nickname:
        save.creature.nickname === previousDefault
          ? nextDefault
          : save.creature.nickname,
    },
  }
}
