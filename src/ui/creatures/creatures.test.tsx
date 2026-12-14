import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Mood, SpeciesId } from '../../game/types.ts'
import {
  CAMPFIRE_ASSETS,
  getCreatureAsset,
  getEggAsset,
  getSpeciesMoodAssets,
} from './assets.ts'
import { Campfire, Creature, Egg } from './index.ts'

const SPECIES: readonly SpeciesId[] = ['bulbasaur', 'charmander', 'squirtle']
const MOODS: readonly Mood[] = ['happy', 'normal', 'sad', 'dirty', 'sleeping']

describe('assets anime en WebP', () => {
  it('resuelve sprites WebP válidos para las 3 especies × 5 ánimos y distingue los estados completados', () => {
    for (const species of SPECIES) {
      for (const mood of MOODS) {
        const asset = getCreatureAsset(species, 1, mood)
        expect(asset).toContain('.webp')
      }
    }

    // Bulbasaur tiene los 5 estados diferenciados
    expect(getSpeciesMoodAssets('bulbasaur', 1).length).toBe(5)
    // Charmander tiene normal y sad diferenciados
    expect(getCreatureAsset('charmander', 1, 'normal')).not.toBe(
      getCreatureAsset('charmander', 1, 'sad'),
    )
  })

  it('usa la fase 1 como respaldo visual cuando se solicitan fases 2 o 3', () => {
    for (const species of SPECIES) {
      for (const mood of MOODS) {
        const baby = getCreatureAsset(species, 1, mood)
        expect(getCreatureAsset(species, 2, mood)).toBe(baby)
        expect(getCreatureAsset(species, 3, mood)).toBe(baby)
      }
    }
  })

  it('devuelve 3 huevos distintos y fogatas encendida y apagada distintas', () => {
    const eggs = new Set(SPECIES.map((species) => getEggAsset(species)))
    expect(eggs.size).toBe(SPECIES.length)
    expect(CAMPFIRE_ASSETS.lit).toContain('.webp')
    expect(CAMPFIRE_ASSETS.unlit).toContain('.webp')
    expect(CAMPFIRE_ASSETS.lit).not.toBe(CAMPFIRE_ASSETS.unlit)
  })
})

describe('Creature, Egg y Campfire (sprites anime)', () => {
  it('renderiza Creature con img y alt en español, conservando el nombre de fase en fases 2 y 3', () => {
    const bulbaHappy = renderToStaticMarkup(
      <Creature species="bulbasaur" stage={1} mood="happy" />,
    )
    const ivysaur = renderToStaticMarkup(
      <Creature species="bulbasaur" stage={2} mood="normal" />,
    )
    const charizard = renderToStaticMarkup(
      <Creature species="charmander" stage={3} mood="sad" />,
    )

    expect(bulbaHappy).toContain('<img')
    expect(bulbaHappy).toContain('alt="Bulbasaur contento"')
    expect(ivysaur).toContain('alt="Ivysaur tranquilo"')
    expect(charizard).toContain('alt="Charizard triste"')
  })

  it('omite las clases de animación cuando animated es false', () => {
    const creatureStatic = renderToStaticMarkup(
      <Creature species="bulbasaur" stage={1} mood="happy" animated={false} />,
    )
    const fireStatic = renderToStaticMarkup(<Campfire lit animated={false} />)

    expect(creatureStatic).not.toContain('animate-')
    expect(fireStatic).not.toContain('animate-')
  })

  it('renderiza Egg con alt según estado y fogata encendida o apagada', () => {
    const warming = renderToStaticMarkup(
      <Egg species="charmander" warming showCampfire />,
    )
    const ready = renderToStaticMarkup(
      <Egg species="squirtle" readyToHatch showCampfire={false} />,
    )
    const unlit = renderToStaticMarkup(
      <Egg species="bulbasaur" warming={false} showCampfire />,
    )

    expect(warming).toContain('alt="Huevo de Charmander calentándose"')
    expect(warming).toContain('alt="Fogata encendida"')
    expect(ready).toContain('alt="Huevo de Squirtle listo para eclosionar"')
    expect(ready).not.toContain('Fogata')
    expect(unlit).toContain('alt="Fogata apagada"')
  })
})
