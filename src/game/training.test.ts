import { describe, expect, it } from 'vitest'
import { createCreature } from './creature.ts'
import { createRng } from './rng.ts'
import {
  addGameXp,
  createEmptyTraining,
  getLevelExtra,
  MAX_STAT_EXTRA,
  MAX_TOTAL_EXTRA,
  TRAINING_UNITS_PER_POINT,
} from './training.ts'
import type { TrainingProgress, TrainingTarget } from './training.ts'
import type { StatKey, TrainingPoints } from './types.ts'
import { addXp, calculateXpGain, getXpToNextLevel, MAX_LEVEL } from './xp.ts'

const STATS: StatKey[] = ['hp', 'attack', 'defense', 'speed']

const START: TrainingProgress = {
  level: 1,
  xp: 0,
  trainingXp: createEmptyTraining(),
  trainingPoints: createEmptyTraining(),
}

function training(values: Partial<TrainingPoints>): TrainingPoints {
  return { ...createEmptyTraining(), ...values }
}

function total(points: TrainingPoints): number {
  return STATS.reduce((sum, stat) => sum + points[stat], 0)
}

function toPoints(units: number): number {
  return units / TRAINING_UNITS_PER_POINT
}

/**
 * Juega hasta el nivel 100 como en la simulación de la #36: 4 partidas al día, bien
 * cuidada, con de 20 a 40 puntos por minijuego y un combate ganado de cada dos.
 */
function playToMaxLevel(targets: TrainingTarget[], seed = 1): TrainingProgress {
  const rng = createRng(seed)
  let progress = START
  let battles = 0
  for (let game = 0; progress.level < MAX_LEVEL; game += 1) {
    const target = targets[game % targets.length]
    const isWin = target === 'none' && battles++ % 2 === 0
    const points =
      target !== 'none'
        ? rng.nextInt(20, 40)
        : isWin
          ? rng.nextInt(40, 70)
          : rng.nextInt(10, 20)
    progress = addGameXp(
      progress,
      calculateXpGain(points, 1.5, game % 4 < 2),
      target,
    )
  }
  return progress
}

/** Extra medio de 30 criaturas en el nivel 100, redondeado a puntos enteros. */
function getAverageExtra(targets: TrainingTarget[]): number[] {
  const runs = Array.from(
    { length: 30 },
    (_, seed) => playToMaxLevel(targets, seed + 1).trainingPoints,
  )
  return STATS.map((stat) =>
    Math.round(
      toPoints(runs.reduce((sum, run) => sum + run[stat], 0)) / runs.length,
    ),
  )
}

describe('números del diseño (#19)', () => {
  it('24 puntos como mucho en una estadística y 48 entre las cuatro', () => {
    expect(MAX_STAT_EXTRA).toBe(24)
    expect(MAX_TOTAL_EXTRA).toBe(48)
  })

  it('solo a Ataque: +24 en Ataque y +7 en las demás', () => {
    expect(getAverageExtra(['attack'])).toEqual([7, 24, 7, 7])
  })

  it('solo al general: +12 en cada una', () => {
    expect(getAverageExtra(['general'])).toEqual([12, 12, 12, 12])
  })

  it('2 de Ataque y 2 combates al día: +19 en Ataque', () => {
    expect(getAverageExtra(['attack', 'none', 'attack', 'none'])[1]).toBe(19)
  })

  it('solo con combates no hay extra', () => {
    expect(playToMaxLevel(['none']).trainingPoints).toEqual(
      createEmptyTraining(),
    )
  })
})

describe('addGameXp: las barras de cada partida', () => {
  it('un minijuego de una estadística llena la total y la suya', () => {
    expect(addGameXp(START, 40, 'attack')).toEqual({
      ...START,
      xp: 40,
      trainingXp: training({ attack: 160 }),
    })
  })

  it('el general da una cuarta parte a cada una: con 40, son 10', () => {
    expect(addGameXp(START, 40, 'general')).toEqual({
      ...START,
      xp: 40,
      trainingXp: { hp: 40, attack: 40, defense: 40, speed: 40 },
    })
  })

  it('el general no pierde nada aunque no se pueda dividir entre 4', () => {
    const { trainingXp } = addGameXp(START, 25, 'general')

    expect(trainingXp).toEqual({ hp: 25, attack: 25, defense: 25, speed: 25 })
    expect(total(trainingXp)).toBe(25 * 4)
  })

  it('un combate solo llena la total', () => {
    expect(addGameXp(START, 40, 'none')).toEqual({ ...START, xp: 40 })
  })

  it('las partidas se van sumando', () => {
    const progress = addGameXp(addGameXp(START, 30, 'speed'), 20, 'general')

    expect(progress.xp).toBe(50)
    expect(progress.trainingXp).toEqual({
      hp: 20,
      attack: 20,
      defense: 20,
      speed: 140,
    })
  })

  it('con ×0 no cambia nada', () => {
    expect(addGameXp(START, 0, 'attack')).toEqual(START)
  })

  it.each([-1, 2.5, NaN, Infinity])('falla con %d puntos', (gain) => {
    expect(() => addGameXp(START, gain, 'attack')).toThrow(RangeError)
  })

  it('no cambia la criatura que recibe', () => {
    const progress = structuredClone(START)
    addGameXp(progress, 110, 'general')

    expect(progress).toEqual(START)
  })
})

describe('addGameXp: al subir de nivel', () => {
  it('gana el extra, las barras vuelven a cero y la total sigue con lo que sobra', () => {
    const progress = addGameXp(
      { ...START, xp: 78, trainingXp: training({ attack: 78 * 4 }) },
      40,
      'attack',
    )

    expect(progress.level).toBe(2)
    expect(progress.xp).toBe(10)
    expect(progress.trainingXp).toEqual(createEmptyTraining())
    expect(progress.trainingPoints).toEqual({
      hp: 800,
      attack: 2400,
      defense: 800,
      speed: 800,
    })
  })

  it('si no sube, el extra no cambia', () => {
    expect(addGameXp(START, 107, 'attack').trainingPoints).toEqual(
      createEmptyTraining(),
    )
  })

  it('el extra se suma al que ya tenía', () => {
    const before = { hp: 10, attack: 20, defense: 30, speed: 40 }
    const { trainingPoints } = addGameXp(
      { ...START, trainingPoints: before },
      108,
      'general',
    )

    expect(trainingPoints).toEqual({
      hp: 1210,
      attack: 1220,
      defense: 1230,
      speed: 1240,
    })
  })

  it('si sube dos niveles de golpe, solo cuenta el que ha entrenado', () => {
    const progress = addGameXp({ ...START, xp: 107 }, 120, 'attack')

    expect(progress.level).toBe(3)
    expect(total(progress.trainingPoints)).toBeLessThanOrEqual(4800)
    expect(progress.trainingXp).toEqual(createEmptyTraining())
  })

  it('en el nivel 100 ya no se acumula nada', () => {
    const top = {
      ...START,
      level: MAX_LEVEL,
      trainingPoints: training({ hp: 7 }),
    }

    expect(addGameXp(top, 40, 'attack')).toEqual(top)
  })

  it('el nivel y la experiencia son los mismos que con addXp', () => {
    let trained = START
    let plain = { level: 1, xp: 0 }
    for (let game = 0; game < 600; game += 1) {
      trained = addGameXp(trained, 20 + (game % 100), 'general')
      plain = addXp(plain, 20 + (game % 100))
      expect({ level: trained.level, xp: trained.xp }).toEqual(plain)
    }
  })
})

describe('getLevelExtra: el reparto de un nivel', () => {
  const COST = 100

  it.each<[string, Partial<TrainingPoints>, TrainingPoints]>([
    ['nada', {}, { hp: 0, attack: 0, defense: 0, speed: 0 }],
    [
      'un cuarto en una: la mitad de su máximo',
      { attack: 100 },
      { hp: 0, attack: 1200, defense: 0, speed: 0 },
    ],
    [
      'la mitad en una: justo el máximo',
      { attack: 200 },
      { hp: 0, attack: 2400, defense: 0, speed: 0 },
    ],
    [
      'la mitad en dos: las dos al máximo',
      { hp: 200, speed: 200 },
      { hp: 2400, attack: 0, defense: 0, speed: 2400 },
    ],
    [
      'todo en una: lo que sobra va a las demás',
      { attack: 400 },
      { hp: 800, attack: 2400, defense: 800, speed: 800 },
    ],
    [
      'tres cuartos en una y uno en otra',
      { attack: 300, hp: 100 },
      { hp: 1600, attack: 2400, defense: 400, speed: 400 },
    ],
  ])('%s', (_case, trainingXp, extra) => {
    expect(getLevelExtra(training(trainingXp), COST)).toEqual(extra)
  })

  it.each([0, -1, 2.5, NaN, Infinity])(
    'falla si el nivel cuesta %d, también con las barras a cero',
    (cost) => {
      expect(() => getLevelExtra(createEmptyTraining(), cost)).toThrow(
        RangeError,
      )
      expect(() => getLevelExtra(training({ attack: 40 }), cost)).toThrow(
        RangeError,
      )
    },
  )

  it('nunca pasa del máximo ni da decimales, con cualquier reparto', () => {
    // Un solo `expect` al final: con uno por reparto, el test tarda varios segundos.
    const wrong: { bars: TrainingPoints; extra: TrainingPoints }[] = []
    for (let hp = 0; hp <= 600; hp += 37) {
      for (let attack = 0; attack <= 600; attack += 41) {
        for (let defense = 0; defense <= 600; defense += 43) {
          for (let speed = 0; speed <= 600; speed += 47) {
            const bars = { hp, attack, defense, speed }
            const extra = getLevelExtra(bars, 113)
            const isValid =
              total(extra) <= 4800 &&
              STATS.every(
                (stat) =>
                  Number.isInteger(extra[stat]) &&
                  extra[stat] >= 0 &&
                  extra[stat] <= 2400,
              )
            if (!isValid) wrong.push({ bars, extra })
          }
        }
      }
    }

    expect(wrong.slice(0, 5)).toEqual([])
  })

  it('entrenar más una estadística nunca le quita', () => {
    let previous = 0
    for (let attack = 0; attack <= 800; attack += 1) {
      const extra = getLevelExtra(training({ attack, hp: 40 }), COST)
      expect(extra.attack).toBeGreaterThanOrEqual(previous)
      previous = extra.attack
    }
  })
})

describe('de principio a fin', () => {
  it('con el máximo en todos los niveles llega justo a 24 y a 48', () => {
    let points = createEmptyTraining()
    for (let level = 1; level < MAX_LEVEL; level += 1) {
      const cost = getXpToNextLevel(level) ?? 0
      const half = cost * 2
      const extra = getLevelExtra(training({ hp: half, speed: half }), cost)
      points = {
        hp: points.hp + extra.hp,
        attack: points.attack + extra.attack,
        defense: points.defense + extra.defense,
        speed: points.speed + extra.speed,
      }
    }

    expect(toPoints(points.hp)).toBe(24)
    expect(toPoints(points.speed)).toBe(24)
    expect(toPoints(total(points))).toBe(48)
  })

  it('una criatura recién creada empieza sin entrenar', () => {
    const creature = createCreature('c1', 'squirtle', 0)

    expect(creature.trainingXp).toEqual(createEmptyTraining())
    expect(creature.trainingPoints).toEqual(createEmptyTraining())
  })
})
