import { describe, expect, it } from 'vitest'
import type { Mood, SpeciesId } from '../../game/types.ts'
import {
  CAMPFIRE_SPRITES,
  CREATURE_SPRITES,
  EGG_SPRITES,
  getCreatureSprite,
  getEggSprite,
} from './sprites/index.ts'

const SPECIES: readonly SpeciesId[] = ['bulbasaur', 'charmander', 'squirtle']
const MOODS: readonly Mood[] = ['happy', 'normal', 'sad', 'dirty', 'sleeping']

describe('sprites de criaturas bebé (Fase 1)', () => {
  it('compila las 3 especies × 5 ánimos a 32×32 con rutas no vacías', () => {
    for (const species of SPECIES) {
      expect(CREATURE_SPRITES[species][1]).toBeDefined()
      for (const mood of MOODS) {
        const sprite = getCreatureSprite(species, 1, mood)
        expect(sprite.width).toBe(32)
        expect(sprite.height).toBe(32)
        expect(sprite.paths.length).toBeGreaterThan(0)
      }
    }
  })

  it('genera sprites visualmente distintos para cada uno de los 5 ánimos de cada especie', () => {
    for (const species of SPECIES) {
      const serialized = new Set(
        MOODS.map((mood) =>
          JSON.stringify(getCreatureSprite(species, 1, mood)),
        ),
      )
      expect(serialized.size).toBe(MOODS.length)
    }
  })

  it('usa la fase 1 como respaldo seguro si se solicitan fases 2 o 3 todavía no dibujadas', () => {
    for (const species of SPECIES) {
      for (const mood of MOODS) {
        const baby = getCreatureSprite(species, 1, mood)
        expect(getCreatureSprite(species, 2, mood)).toEqual(baby)
        expect(getCreatureSprite(species, 3, mood)).toEqual(baby)
      }
    }
  })
})

describe('sprites de huevos y fogata', () => {
  it('compila los 3 huevos diferenciados a 32×32 y son distintos entre sí', () => {
    const serialized = new Set<string>()
    for (const species of SPECIES) {
      const egg = getEggSprite(species)
      expect(egg).toEqual(EGG_SPRITES[species])
      expect(egg.width).toBe(32)
      expect(egg.height).toBe(32)
      expect(egg.paths.length).toBeGreaterThan(0)
      serialized.add(JSON.stringify(egg))
    }
    expect(serialized.size).toBe(SPECIES.length)
  })

  it('compila todas las capas de la fogata a 32×20 con rutas válidas', () => {
    const layers = [
      CAMPFIRE_SPRITES.unlit,
      CAMPFIRE_SPRITES.litBase,
      CAMPFIRE_SPRITES.flameOuter,
      CAMPFIRE_SPRITES.flameInner,
      CAMPFIRE_SPRITES.embers,
    ]

    for (const layer of layers) {
      expect(layer.width).toBe(32)
      expect(layer.height).toBe(20)
      expect(layer.paths.length).toBeGreaterThan(0)
    }
  })
})
