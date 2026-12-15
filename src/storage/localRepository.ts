import type { SaveRepository } from './SaveRepository.ts'
import type { SaveData } from '../game/types.ts'

export const SAVE_KEY = 'egg-pocket:save'

const CURRENT_VERSION = 1

function createNewGame(): SaveData {
  return { version: CURRENT_VERSION, creature: null }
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
    'creature' in value &&
    typeof value.creature === 'object'
  )
}

export function createLocalRepository(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
): SaveRepository {
  return {
    async load() {
      const text = storage.getItem(SAVE_KEY)

      if (text === null) {
        return createNewGame()
      }

      const data = parseJson(text)

      return isSaveData(data) ? data : createNewGame()
    },

    async save(data) {
      storage.setItem(SAVE_KEY, JSON.stringify(data))
    },
  }
}
