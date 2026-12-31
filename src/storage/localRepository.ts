import { UnsupportedVersionError } from './SaveRepository.ts'
import type { SaveRepository } from './SaveRepository.ts'
import type {
  Creature,
  EggState,
  EnergyState,
  NeedsState,
  SaveData,
  TrainingPoints,
} from '../game/types.ts'
import { SPECIES_LIST } from '../game/data/species.ts'
import { createEmptyTraining } from '../game/training.ts'

export const SAVE_KEY = 'egg-pocket:save'

const CURRENT_VERSION = 1

function createNewGame(): SaveData {
  return {
    version: CURRENT_VERSION,
    creature: null,
    playerName: null,
    lastVisitAt: null,
  }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

function isSaveData(value: unknown): value is SaveData {
  return (
    isRecord(value) &&
    'version' in value &&
    value.version === CURRENT_VERSION &&
    'playerName' in value &&
    (value.playerName === null || typeof value.playerName === 'string') &&
    'lastVisitAt' in value &&
    (value.lastVisitAt === null || typeof value.lastVisitAt === 'number') &&
    'creature' in value &&
    (value.creature === null || isCreature(value.creature))
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNeedsState(value: unknown): value is NeedsState {
  return (
    isRecord(value) &&
    typeof value.satiety === 'number' &&
    typeof value.hygiene === 'number' &&
    typeof value.happiness === 'number' &&
    typeof value.satietyUpdatedAt === 'number' &&
    typeof value.hygieneUpdatedAt === 'number' &&
    typeof value.happinessUpdatedAt === 'number' &&
    (value.lastPettedAt === null || typeof value.lastPettedAt === 'number')
  )
}

function isEggState(value: unknown): value is EggState {
  return (
    isRecord(value) &&
    typeof value.hatchAt === 'number' &&
    (value.lastWarmedAt === null || typeof value.lastWarmedAt === 'number')
  )
}

function isEnergyState(value: unknown): value is EnergyState {
  return (
    isRecord(value) &&
    typeof value.current === 'number' &&
    typeof value.updatedAt === 'number'
  )
}

/** Lo que solo puede sumar: un entero, de 0 en adelante. */
function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

function isTrainingPoints(value: unknown): value is TrainingPoints {
  return (
    isRecord(value) &&
    isCount(value.hp) &&
    isCount(value.attack) &&
    isCount(value.defense) &&
    isCount(value.speed)
  )
}

function isCreature(value: unknown): value is Creature {
  return (
    isRecord(value) &&
    SPECIES_LIST.some((species) => species.id === value.speciesId) &&
    typeof value.id === 'string' &&
    typeof value.nickname === 'string' &&
    (value.stage === 1 || value.stage === 2 || value.stage === 3) &&
    typeof value.level === 'number' &&
    Number.isInteger(value.level) &&
    value.level >= 1 &&
    isCount(value.xp) &&
    (value.egg === null || isEggState(value.egg)) &&
    isNeedsState(value.needs) &&
    isEnergyState(value.energy) &&
    isTrainingPoints(value.trainingXp) &&
    isTrainingPoints(value.trainingPoints) &&
    Array.isArray(value.moveIds) &&
    value.moveIds.every((id) => typeof id === 'string')
  )
}

/**
 * Las criaturas guardadas antes de existir las barras de entrenamiento (#19) no las
 * tienen. Se ponen a cero, para que esa partida siga siendo válida y no se pierda.
 */
function addMissingTraining(data: unknown): unknown {
  if (
    !isRecord(data) ||
    !isRecord(data.creature) ||
    data.creature.trainingXp !== undefined
  ) {
    return data
  }

  return {
    ...data,
    creature: { ...data.creature, trainingXp: createEmptyTraining() },
  }
}

function isNewerVersion(value: unknown): boolean {
  return (
    typeof value === 'object' &&
    value !== null &&
    'version' in value &&
    typeof value.version === 'number' &&
    value.version > CURRENT_VERSION
  )
}

/** `key` es el nombre con el que se guarda: cada nombre es una partida distinta. */
export function createLocalRepository(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  key = SAVE_KEY,
): SaveRepository {
  function readStored(): unknown {
    const text = storage.getItem(key)
    const data = text === null ? null : parseJson(text)

    if (isNewerVersion(data)) {
      throw new UnsupportedVersionError()
    }

    return data
  }

  return {
    async load() {
      const data = addMissingTraining(readStored())

      return isSaveData(data) ? data : createNewGame()
    },

    async save(data) {
      // Otra pestaña ya actualizada puede haber guardado con un formato más nuevo.
      readStored()
      storage.setItem(key, JSON.stringify(data))
    },
  }
}
