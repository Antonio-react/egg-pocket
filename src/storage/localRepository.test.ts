import { describe, expect, it } from 'vitest'
import type { Creature, SaveData } from '../game/types.ts'
import { SAVE_KEY, createLocalRepository } from './localRepository.ts'
import { UnsupportedVersionError } from './SaveRepository.ts'

const NOW = 1_700_000_000_000

const NEW_GAME: SaveData = { version: 1, creature: null }

/** Partida guardada por una versión de la app más nueva que este código. */
const NEWER_SAVE = '{"version":2,"creature":null}'

/** Imita el `localStorage` del navegador, que no está disponible en los tests. */
function createFakeStorage() {
  const items = new Map<string, string>()

  return {
    getItem: (key: string): string | null => items.get(key) ?? null,
    setItem: (key: string, value: string): void => {
      items.set(key, value)
    },
  }
}

function makeCreature(overrides: Partial<Creature> = {}): Creature {
  return {
    id: 'creature-1',
    speciesId: 'bulbasaur',
    nickname: 'Brote',
    stage: 1,
    level: 1,
    xp: 0,
    egg: { hatchAt: NOW, lastWarmedAt: null },
    needs: {
      satiety: 75,
      hygiene: 49,
      happiness: 100,
      satietyUpdatedAt: NOW,
      hygieneUpdatedAt: NOW,
      happinessUpdatedAt: NOW,
      lastPettedAt: null,
    },
    energy: { current: 5, updatedAt: NOW },
    trainingPoints: { hp: 0, attack: 0, defense: 0, speed: 0 },
    moveIds: [],
    ...overrides,
  }
}

describe('load', () => {
  it('devuelve una partida nueva si no hay nada guardado', async () => {
    const repository = createLocalRepository(createFakeStorage())

    expect(await repository.load()).toEqual(NEW_GAME)
  })

  it.each([
    ['no es JSON', '{"version":1,'],
    ['es null', 'null'],
    ['es un número', '42'],
    ['es una lista', '[]'],
    ['no tiene versión', '{"creature":null}'],
    [
      'tiene una versión que no es un número',
      '{"version":"1","creature":null}',
    ],
    ['tiene una versión menor que 1', '{"version":0,"creature":null}'],
    ['no tiene criatura', '{"version":1}'],
    ['tiene una criatura que no es un objeto', '{"version":1,"creature":"a"}'],
    ['tiene una lista como criatura', '{"version":1,"creature":[]}'],
  ])('devuelve una partida nueva si el dato %s', async (_case, stored) => {
    const storage = createFakeStorage()
    storage.setItem(SAVE_KEY, stored)

    expect(await createLocalRepository(storage).load()).toEqual(NEW_GAME)
  })

  it('falla si la partida es de una versión posterior, sin modificarla', async () => {
    const storage = createFakeStorage()
    storage.setItem(SAVE_KEY, NEWER_SAVE)

    await expect(createLocalRepository(storage).load()).rejects.toThrow(
      UnsupportedVersionError,
    )
    expect(storage.getItem(SAVE_KEY)).toBe(NEWER_SAVE)
  })
})

describe('save', () => {
  it('conserva la partida al volver a abrir la app', async () => {
    const storage = createFakeStorage()
    const data: SaveData = { version: 1, creature: makeCreature() }

    await createLocalRepository(storage).save(data)

    // Otro repositorio con el mismo almacén equivale a cerrar y abrir la app.
    expect(await createLocalRepository(storage).load()).toEqual(data)
  })

  it('sustituye la partida anterior', async () => {
    const repository = createLocalRepository(createFakeStorage())
    const latest: SaveData = {
      version: 1,
      creature: makeCreature({ level: 2, egg: null }),
    }

    await repository.save({ version: 1, creature: makeCreature() })
    await repository.save(latest)

    expect(await repository.load()).toEqual(latest)
  })

  it('no sobrescribe una partida de una versión posterior', async () => {
    const storage = createFakeStorage()
    const repository = createLocalRepository(storage)
    await repository.save(NEW_GAME)

    // Otra pestaña, ya actualizada, guarda con un formato más nuevo.
    storage.setItem(SAVE_KEY, NEWER_SAVE)

    await expect(repository.save(NEW_GAME)).rejects.toThrow(
      UnsupportedVersionError,
    )
    expect(storage.getItem(SAVE_KEY)).toBe(NEWER_SAVE)
  })

  it('guarda encima de un dato roto', async () => {
    const storage = createFakeStorage()
    storage.setItem(SAVE_KEY, '{"version":1,')
    const repository = createLocalRepository(storage)

    await repository.save(NEW_GAME)

    expect(await repository.load()).toEqual(NEW_GAME)
  })
})
