import { describe, expect, it } from 'vitest'
import { createCreature, hatchCreature } from '../game/creature.ts'
import { HATCH_DURATION_MS } from '../game/egg.ts'
import type { Creature, SaveData } from '../game/types.ts'
import { SAVE_KEY, createLocalRepository } from './localRepository.ts'
import { UnsupportedVersionError } from './SaveRepository.ts'

const NOW = 1_700_000_000_000

const NEW_GAME: SaveData = {
  version: 1,
  playerName: null,
  lastVisitAt: null,
  creature: null,
}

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

/** Texto de una partida nueva con algunos campos cambiados (`undefined` quita el campo). */
function storedWith(changes: Record<string, unknown>): string {
  return JSON.stringify({ ...NEW_GAME, ...changes })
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
    trainingXp: { hp: 0, attack: 0, defense: 0, speed: 0 },
    trainingPoints: { hp: 0, attack: 0, defense: 0, speed: 0 },
    moveIds: [],
    ...overrides,
  }
}

/** Copia de `target` con otro valor en `path` («needs.satiety»). `undefined` quita el campo. */
function replaceAt(target: object, path: string, value: unknown): object {
  const [key, ...rest] = path.split('.')
  if (rest.length === 0) {
    return { ...target, [key]: value }
  }

  const nested: object = Reflect.get(target, key)
  return { ...target, [key]: replaceAt(nested, rest.join('.'), value) }
}

/** Carga una partida empezada a la que se le ha cambiado un dato de la criatura. */
function loadWithCreatureField(path: string, value: unknown) {
  const storage = createFakeStorage()
  storage.setItem(
    SAVE_KEY,
    storedWith({
      playerName: 'Ana',
      lastVisitAt: NOW,
      creature: replaceAt(makeCreature(), path, value),
    }),
  )

  return createLocalRepository(storage).load()
}

/** Todos los datos de la criatura, cada uno con un valor de un tipo que no es el suyo. */
const CREATURE_FIELDS: [path: string, wrongType: unknown][] = [
  ['id', 1],
  ['speciesId', 1],
  ['nickname', 1],
  ['stage', '1'],
  ['level', '1'],
  ['xp', '0'],
  ['egg', 'a'],
  ['egg.hatchAt', '1'],
  ['egg.lastWarmedAt', '1'],
  ['needs', 'a'],
  ['needs.satiety', '75'],
  ['needs.hygiene', '49'],
  ['needs.happiness', '100'],
  ['needs.satietyUpdatedAt', '1'],
  ['needs.hygieneUpdatedAt', '1'],
  ['needs.happinessUpdatedAt', '1'],
  ['needs.lastPettedAt', '1'],
  ['energy', 5],
  ['energy.current', '5'],
  ['energy.updatedAt', '1'],
  ['trainingXp', 0],
  ['trainingXp.hp', '0'],
  ['trainingXp.attack', '0'],
  ['trainingXp.defense', '0'],
  ['trainingXp.speed', '0'],
  ['trainingPoints', 0],
  ['trainingPoints.hp', '0'],
  ['trainingPoints.attack', '0'],
  ['trainingPoints.defense', '0'],
  ['trainingPoints.speed', '0'],
  ['moveIds', 'a'],
]

/** Los únicos datos de la criatura que pueden valer `null`. */
const NULLABLE_FIELDS = ['egg', 'egg.lastWarmedAt', 'needs.lastPettedAt']

describe('dónde se guarda', () => {
  it('la partida del juego conserva su nombre: cambiarlo borraría las que ya existen', async () => {
    const storage = createFakeStorage()

    await createLocalRepository(storage).save(NEW_GAME)

    expect(storage.getItem('egg-pocket:save')).toBe(JSON.stringify(NEW_GAME))
  })

  it('dos partidas con nombres distintos no se tocan', async () => {
    const storage = createFakeStorage()
    const game = createLocalRepository(storage)
    const other = createLocalRepository(storage, 'otra-partida')
    const mine: SaveData = { ...NEW_GAME, creature: makeCreature() }
    const theirs: SaveData = { ...NEW_GAME, playerName: 'Oak' }

    await game.save(mine)
    expect(await other.load()).toEqual(NEW_GAME)

    await other.save(theirs)
    expect(await game.load()).toEqual(mine)
    expect(await other.load()).toEqual(theirs)
  })

  it('una versión posterior en otra partida no impide guardar esta', async () => {
    const storage = createFakeStorage()
    storage.setItem(SAVE_KEY, NEWER_SAVE)
    const other = createLocalRepository(storage, 'otra-partida')

    await other.save(NEW_GAME)

    expect(await other.load()).toEqual(NEW_GAME)
    expect(storage.getItem(SAVE_KEY)).toBe(NEWER_SAVE)
  })
})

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
    ['no tiene versión', storedWith({ version: undefined })],
    ['tiene una versión que no es un número', storedWith({ version: '1' })],
    ['tiene una versión menor que 1', storedWith({ version: 0 })],
    ['no tiene criatura', storedWith({ creature: undefined })],
    ['tiene una criatura que no es un objeto', storedWith({ creature: 'a' })],
    ['tiene una lista como criatura', storedWith({ creature: [] })],
    ['no tiene nombre de jugador', storedWith({ playerName: undefined })],
    ['tiene un nombre que no es un texto', storedWith({ playerName: 42 })],
    ['no tiene última visita', storedWith({ lastVisitAt: undefined })],
    [
      'tiene una última visita que no es un número',
      storedWith({ lastVisitAt: '42' }),
    ],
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

describe('load con la criatura incompleta o estropeada: empieza de cero', () => {
  it('si la criatura está vacía', async () => {
    const storage = createFakeStorage()
    storage.setItem(SAVE_KEY, storedWith({ playerName: 'Ana', creature: {} }))

    expect(await createLocalRepository(storage).load()).toEqual(NEW_GAME)
  })

  it.each(
    // Las partidas de antes de la #19 no tienen barras: se ponen a cero al cargar.
    CREATURE_FIELDS.filter(([path]) => path !== 'trainingXp'),
  )('si le falta %s', async (path) => {
    expect(await loadWithCreatureField(path, undefined)).toEqual(NEW_GAME)
  })

  it.each(CREATURE_FIELDS)('si %s es de otro tipo', async (path, wrongType) => {
    expect(await loadWithCreatureField(path, wrongType)).toEqual(NEW_GAME)
  })

  it.each(CREATURE_FIELDS.filter(([path]) => !NULLABLE_FIELDS.includes(path)))(
    'si %s es null',
    async (path) => {
      expect(await loadWithCreatureField(path, null)).toEqual(NEW_GAME)
    },
  )

  it.each([
    ['una especie que no existe', 'speciesId', 'pikachu'],
    ['una fase que no existe', 'stage', 4],
    ['el nivel 0', 'level', 0],
    ['un nivel negativo', 'level', -3],
    ['un nivel con decimales', 'level', 2.5],
    ['experiencia negativa', 'xp', -1],
    ['experiencia con decimales', 'xp', 0.5],
    ['una barra negativa', 'trainingXp.attack', -4],
    ['una barra con decimales', 'trainingXp.speed', 1.5],
    ['un extra negativo', 'trainingPoints.hp', -1],
    ['un extra con decimales', 'trainingPoints.defense', 0.5],
    ['un movimiento que no es un texto', 'moveIds', ['latigo', 7]],
  ])('si tiene %s', async (_case, path, value) => {
    expect(await loadWithCreatureField(path, value)).toEqual(NEW_GAME)
  })
})

describe('load con una criatura buena: no se pierde', () => {
  async function saveAndLoad(creature: Creature) {
    const data: SaveData = {
      ...NEW_GAME,
      playerName: 'Ana',
      lastVisitAt: NOW,
      creature,
    }
    const repository = createLocalRepository(createFakeStorage())
    await repository.save(data)

    return { loaded: await repository.load(), data }
  }

  it.each<[string, Partial<Creature>]>([
    ['un huevo sin calentar', { egg: { hatchAt: NOW, lastWarmedAt: null } }],
    ['un huevo ya calentado', { egg: { hatchAt: NOW, lastWarmedAt: NOW } }],
    ['nacida', { egg: null }],
    ['un Charmander', { speciesId: 'charmander' }],
    ['un Squirtle', { speciesId: 'squirtle' }],
    ['juvenil, con experiencia', { egg: null, stage: 2, level: 16, xp: 40 }],
    ['adulta', { egg: null, stage: 3, level: 100 }],
    [
      'entrenada',
      {
        egg: null,
        level: 20,
        xp: 90,
        trainingXp: { hp: 40, attack: 160, defense: 0, speed: 25 },
        trainingPoints: { hp: 800, attack: 45600, defense: 800, speed: 800 },
      },
    ],
    ['con movimientos', { egg: null, moveIds: ['latigo', 'placaje'] }],
    ['sin apodo', { nickname: '' }],
    [
      'agotada y con todo a 0',
      {
        egg: null,
        energy: { current: 0, updatedAt: NOW },
        needs: {
          satiety: 0,
          hygiene: 0,
          happiness: 0,
          satietyUpdatedAt: NOW,
          hygieneUpdatedAt: NOW,
          happinessUpdatedAt: NOW,
          lastPettedAt: NOW,
        },
      },
    ],
  ])('%s', async (_case, overrides) => {
    const { loaded, data } = await saveAndLoad(makeCreature(overrides))

    expect(loaded).toEqual(data)
  })

  it.each(['bulbasaur', 'charmander', 'squirtle'] as const)(
    'la que crea el juego al elegir a %s, en el huevo y al nacer',
    async (speciesId) => {
      const inEgg = createCreature('c1', speciesId, NOW)
      const born = hatchCreature(inEgg, NOW + HATCH_DURATION_MS)
      expect(born.egg).toBeNull()

      for (const creature of [inEgg, born]) {
        const { loaded, data } = await saveAndLoad(creature)
        expect(loaded).toEqual(data)
      }
    },
  )

  it('de antes de las barras de entrenamiento: sigue igual, con las barras a cero', async () => {
    const old = makeCreature({ egg: null, level: 12, xp: 40, nickname: 'Tuga' })
    const storage = createFakeStorage()
    storage.setItem(
      SAVE_KEY,
      storedWith({
        playerName: 'Ana',
        creature: { ...old, trainingXp: undefined },
      }),
    )
    expect(storage.getItem(SAVE_KEY)).not.toContain('trainingXp')

    const repository = createLocalRepository(storage)
    const loaded = await repository.load()
    expect(loaded.creature).toEqual(old)

    // Al guardarla ya lleva las barras, y se vuelve a abrir igual.
    await repository.save(loaded)
    expect(await createLocalRepository(storage).load()).toEqual(loaded)
  })

  it('con un dato de más que este código no conoce', async () => {
    const { creature } = await loadWithCreatureField('shiny', true)

    expect(creature).toEqual({ ...makeCreature(), shiny: true })
  })
})

describe('save', () => {
  it('conserva la partida al volver a abrir la app', async () => {
    const storage = createFakeStorage()
    const data: SaveData = {
      version: 1,
      playerName: 'Antonio',
      lastVisitAt: NOW,
      creature: makeCreature(),
    }

    await createLocalRepository(storage).save(data)

    // Otro repositorio con el mismo almacén equivale a cerrar y abrir la app.
    expect(await createLocalRepository(storage).load()).toEqual(data)
  })

  it('conserva el nombre aunque todavía no haya elegido huevo', async () => {
    const storage = createFakeStorage()
    const data: SaveData = {
      ...NEW_GAME,
      playerName: 'Antonio',
      lastVisitAt: NOW,
    }

    await createLocalRepository(storage).save(data)

    expect(await createLocalRepository(storage).load()).toEqual(data)
  })

  it('sustituye la partida anterior', async () => {
    const repository = createLocalRepository(createFakeStorage())
    const latest: SaveData = {
      ...NEW_GAME,
      creature: makeCreature({ level: 2, egg: null }),
    }

    await repository.save({ ...NEW_GAME, creature: makeCreature() })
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
