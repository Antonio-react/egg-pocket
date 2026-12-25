import { UnsupportedVersionError } from './SaveRepository.ts'
import type { SaveRepository } from './SaveRepository.ts'
import type { SaveData } from '../game/types.ts'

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
    typeof value === 'object' &&
    value !== null &&
    'version' in value &&
    value.version === CURRENT_VERSION &&
    'playerName' in value &&
    (value.playerName === null || typeof value.playerName === 'string') &&
    'lastVisitAt' in value &&
    (value.lastVisitAt === null || typeof value.lastVisitAt === 'number') &&
    'creature' in value &&
    (value.creature === null ||
      (typeof value.creature === 'object' && !Array.isArray(value.creature)))
  )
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
      const data = readStored()

      return isSaveData(data) ? data : createNewGame()
    },

    async save(data) {
      // Otra pestaña ya actualizada puede haber guardado con un formato más nuevo.
      readStored()
      storage.setItem(key, JSON.stringify(data))
    },
  }
}
