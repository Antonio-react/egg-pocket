import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import type { Mood, SpeciesId } from '../../game/types.ts'
import {
  CAMPFIRE_ASSETS,
  getCreatureAsset,
  getEggAsset,
  getSpeciesMoodAssets,
} from './assets.ts'
import {
  Campfire,
  Creature,
  Egg,
  MoodAccents,
  preloadSpeciesAssets,
} from './index.ts'

const SPECIES: readonly SpeciesId[] = ['bulbasaur', 'charmander', 'squirtle']
const MOODS: readonly Mood[] = ['happy', 'normal', 'sad', 'dirty', 'sleeping']

const originalImage = globalThis.Image

afterEach(() => {
  globalThis.Image = originalImage
})

describe('assets anime en WebP', () => {
  it('resuelve sprites WebP válidos y únicos para las 3 especies × 5 ánimos', () => {
    for (const species of SPECIES) {
      for (const mood of MOODS) {
        const asset = getCreatureAsset(species, 1, mood)
        expect(asset).toContain('.webp')
      }
      expect(getSpeciesMoodAssets(species, 1).length).toBe(MOODS.length)
    }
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

  it('devuelve 3 huevos distintos y capas de fogata encendida y apagada distintas', () => {
    const eggs = new Set(SPECIES.map((species) => getEggAsset(species)))
    expect(eggs.size).toBe(SPECIES.length)
    expect(CAMPFIRE_ASSETS.litBase).toContain('.webp')
    expect(CAMPFIRE_ASSETS.flame).toContain('.webp')
    expect(CAMPFIRE_ASSETS.unlit).toContain('.webp')
    expect(CAMPFIRE_ASSETS.litBase).not.toBe(CAMPFIRE_ASSETS.unlit)
    expect(CAMPFIRE_ASSETS.litBase).not.toBe(CAMPFIRE_ASSETS.flame)
  })

  it('precarga cada URL de una especie una sola vez mediante preloadSpeciesAssets', () => {
    const loadedSrcs: string[] = []
    class MockImage {
      set src(value: string) {
        loadedSrcs.push(value)
      }
    }
    globalThis.Image = MockImage as unknown as typeof Image

    preloadSpeciesAssets('bulbasaur', 1)
    preloadSpeciesAssets('bulbasaur', 1)

    expect(loadedSrcs).toHaveLength(5)
    expect(new Set(loadedSrcs).size).toBe(5)
  })
})

describe('Creature, Egg, Campfire y MoodAccents (sprites anime)', () => {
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

  it('usa dos sombras propias en Charmander dormido y sombra única en el resto', () => {
    const charSleeping = renderToStaticMarkup(
      <Creature species="charmander" stage={1} mood="sleeping" />,
    )
    const bulbaSleeping = renderToStaticMarkup(
      <Creature species="bulbasaur" stage={1} mood="sleeping" />,
    )

    expect(charSleeping).toContain('top-[74%]')
    expect(charSleeping).toContain('left-[8%]')
    expect(charSleeping).toContain('top-[89%]')
    expect(charSleeping).toContain('left-[40%]')
    expect(charSleeping).not.toContain('bottom-[6%]')
    expect(bulbaSleeping).toContain('bottom-[6%]')
  })

  it('renderiza MoodAccents con overflow-visible, ondas en dirty y tres zzz posicionadas por especie', () => {
    const dirtyHtml = renderToStaticMarkup(
      <MoodAccents species="bulbasaur" mood="dirty" animated />,
    )
    const bulbaSleep = renderToStaticMarkup(
      <MoodAccents species="bulbasaur" mood="sleeping" animated />,
    )
    const charSleep = renderToStaticMarkup(
      <MoodAccents species="charmander" mood="sleeping" animated />,
    )
    const squirtleSleep = renderToStaticMarkup(
      <MoodAccents species="squirtle" mood="sleeping" animated />,
    )

    expect(dirtyHtml).toContain('overflow-visible')
    expect(dirtyHtml).toContain('-10')

    expect(bulbaSleep).toContain('overflow-visible')
    expect(bulbaSleep).toContain('translate(16 31)')
    expect(charSleep).toContain('translate(48 39)')
    expect(squirtleSleep).toContain('translate(48 50)')
    expect(bulbaSleep.match(/<path /g)).toHaveLength(3)
  })

  it('omite animaciones cuando animated es false y anima las dos capas de llama + resplandor en Campfire', () => {
    const creatureStatic = renderToStaticMarkup(
      <Creature species="bulbasaur" stage={1} mood="happy" animated={false} />,
    )
    const fireStatic = renderToStaticMarkup(<Campfire lit animated={false} />)
    const fireAnimated = renderToStaticMarkup(<Campfire lit />)

    expect(creatureStatic).not.toContain('animate-')
    expect(fireStatic).not.toContain('animate-')
    expect(fireAnimated).toContain('animate-fire-glow')
    expect(fireAnimated).toMatch(
      /src="[^"]*campfire-flame[^"]*"[^>]*class="[^"]*animate-fire-flicker/,
    )
    expect(fireAnimated).toMatch(
      /src="[^"]*campfire-flame[^"]*"[^>]*class="[^"]*animate-fire-core/,
    )
    expect(fireAnimated).toMatch(
      /src="[^"]*campfire-lit-base[^"]*"[^>]*alt="Fogata encendida"/,
    )
    expect(fireAnimated).not.toMatch(
      /alt="Fogata encendida"[^>]*animate-fire-flicker/,
    )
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
