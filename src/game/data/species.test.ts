import { describe, expect, it } from 'vitest'
import type { SpeciesId, Stage, Stats } from '../types.ts'
import {
  SPECIES,
  SPECIES_LIST,
  getSpecies,
  getSpeciesStage,
} from './species.ts'

const EXPECTED_IDS: readonly SpeciesId[] = [
  'bulbasaur',
  'charmander',
  'squirtle',
]

const EXPECTED_STAGES: readonly Stage[] = [1, 2, 3, 4]

function sumStats(stats: Stats): number {
  return stats.hp + stats.attack + stats.defense + stats.speed
}

function statValues(stats: Stats): number[] {
  return [stats.hp, stats.attack, stats.defense, stats.speed]
}

describe('SPECIES y SPECIES_LIST', () => {
  it('contiene exactamente las 3 especies iniciales en orden planta, fuego y agua', () => {
    expect(Object.keys(SPECIES).sort()).toEqual([...EXPECTED_IDS].sort())
    expect(SPECIES_LIST.map((species) => species.id)).toEqual(EXPECTED_IDS)
    expect(SPECIES_LIST).toHaveLength(3)
  })

  it('cada especie tiene identificador, tipo elemental y textos válidos', () => {
    const expectedTypes: Record<SpeciesId, 'plant' | 'fire' | 'water'> = {
      bulbasaur: 'plant',
      charmander: 'fire',
      squirtle: 'water',
    }

    for (const id of EXPECTED_IDS) {
      const species = SPECIES[id]
      expect(species.id).toBe(id)
      expect(species.type).toBe(expectedTypes[id])
      expect(species.name.trim().length).toBeGreaterThan(0)
      expect(species.description.trim().length).toBeGreaterThan(0)
    }
  })
})

describe('fases evolutivas', () => {
  it('cada especie tiene 4 fases con niveles mínimos 1, 16, 36 y 70 y sus evoluciones correspondientes', () => {
    const expectedEvolutionNames: Record<
      SpeciesId,
      [string, string, string, string]
    > = {
      bulbasaur: ['Bulbasaur', 'Ivysaur', 'Venusaur', 'Mega-Venusaur'],
      charmander: ['Charmander', 'Charmeleon', 'Charizard', 'Mega-Charizard'],
      squirtle: ['Squirtle', 'Wartortle', 'Blastoise', 'Mega-Blastoise'],
    }

    for (const id of EXPECTED_IDS) {
      const species = SPECIES[id]
      const stageKeys = Object.keys(species.stages).map(Number)
      expect(stageKeys).toEqual([1, 2, 3, 4])

      expect(species.stages[1].minLevel).toBe(1)
      expect(species.stages[2].minLevel).toBe(16)
      expect(species.stages[3].minLevel).toBe(36)
      expect(species.stages[4].minLevel).toBe(70)

      expect(species.stages[1].name).toBe(species.name)

      const names = EXPECTED_STAGES.map((stage) => species.stages[stage].name)
      expect(names).toEqual(expectedEvolutionNames[id])
      expect(new Set(names).size).toBe(4)

      for (const stage of EXPECTED_STAGES) {
        expect(species.stages[stage].description.trim().length).toBeGreaterThan(
          0,
        )
      }
    }
  })
})

describe('integridad y equilibrio de estadísticas', () => {
  it('todas las estadísticas base y de crecimiento son enteros positivos y suman 100 y 12 respectivamente', () => {
    for (const species of SPECIES_LIST) {
      for (const value of [
        ...statValues(species.baseStats),
        ...statValues(species.statGrowth),
      ]) {
        expect(Number.isInteger(value)).toBe(true)
        expect(value).toBeGreaterThan(0)
      }

      expect(sumStats(species.baseStats)).toBe(100)
      expect(sumStats(species.statGrowth)).toBe(12)
    }
  })

  it('diferencia los arquetipos de cada especie inicial', () => {
    const maxHp = Math.max(...SPECIES_LIST.map((s) => s.baseStats.hp))
    const maxAttack = Math.max(...SPECIES_LIST.map((s) => s.baseStats.attack))
    const maxDefense = Math.max(...SPECIES_LIST.map((s) => s.baseStats.defense))
    const maxSpeed = Math.max(...SPECIES_LIST.map((s) => s.baseStats.speed))

    expect(SPECIES.bulbasaur.baseStats.hp).toBe(maxHp)
    expect(SPECIES.charmander.baseStats.attack).toBe(maxAttack)
    expect(SPECIES.charmander.baseStats.speed).toBe(maxSpeed)
    expect(SPECIES.squirtle.baseStats.defense).toBe(maxDefense)
  })
})

describe('helpers de acceso a especies', () => {
  it('getSpecies devuelve la especie correspondiente para cada SpeciesId', () => {
    for (const id of EXPECTED_IDS) {
      expect(getSpecies(id)).toBe(SPECIES[id])
    }
  })

  it('getSpeciesStage devuelve la información de la fase correspondiente', () => {
    for (const id of EXPECTED_IDS) {
      for (const stage of EXPECTED_STAGES) {
        expect(getSpeciesStage(id, stage)).toBe(SPECIES[id].stages[stage])
      }
    }
  })
})
