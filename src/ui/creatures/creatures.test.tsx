import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import type { CreaturePose, Mood, SpeciesId } from '../../game/types.ts'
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
const POSES: readonly CreaturePose[] = [
  'happy',
  'normal',
  'sad',
  'dirty',
  'sad-dirty',
  'sleeping',
  'sleeping-dirty',
  'peeking',
  'peeking-dirty',
]

function makeMood(overrides: Partial<Mood> = {}): Mood {
  return {
    base: 'normal',
    dirty: false,
    hungry: false,
    unhappy: false,
    sleeping: false,
    peeking: false,
    ...overrides,
  }
}

const originalImage = globalThis.Image

afterEach(() => {
  globalThis.Image = originalImage
})

describe('assets anime en WebP', () => {
  it('resuelve sprites WebP válidos y únicos para las 3 especies × 9 poses', () => {
    for (const species of SPECIES) {
      for (const pose of POSES) {
        const asset = getCreatureAsset(species, 1, pose)
        expect(asset).toContain('.webp')
      }
      expect(getSpeciesMoodAssets(species, 1).length).toBe(POSES.length)
    }
  })

  it('usa la fase 1 como respaldo visual cuando se solicitan fases 2 o 3', () => {
    for (const species of SPECIES) {
      for (const pose of POSES) {
        const baby = getCreatureAsset(species, 1, pose)
        expect(getCreatureAsset(species, 2, pose)).toBe(baby)
        expect(getCreatureAsset(species, 3, pose)).toBe(baby)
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

    expect(loadedSrcs).toHaveLength(POSES.length)
    expect(new Set(loadedSrcs).size).toBe(POSES.length)
  })
})

describe('Creature, Egg, Campfire y MoodAccents (sprites anime)', () => {
  it('renderiza Creature con img y alt en español, conservando el nombre de fase en fases 2 y 3', () => {
    const bulbaHappy = renderToStaticMarkup(
      <Creature
        species="bulbasaur"
        stage={1}
        mood={makeMood({ base: 'happy' })}
      />,
    )
    const ivysaur = renderToStaticMarkup(
      <Creature
        species="bulbasaur"
        stage={2}
        mood={makeMood({ base: 'normal' })}
      />,
    )
    const charizard = renderToStaticMarkup(
      <Creature
        species="charmander"
        stage={3}
        mood={makeMood({ base: 'sad', dirty: true, hungry: true })}
      />,
    )

    expect(bulbaHappy).toContain('<img')
    expect(bulbaHappy).toContain('alt="Bulbasaur contento"')
    expect(ivysaur).toContain('alt="Ivysaur tranquilo"')
    expect(charizard).toContain('alt="Charizard triste y sucio"')
    expect(charizard).toContain('data-pose="sad-dirty"')
  })

  it('usa dos sombras propias en Charmander en todas las poses dormidas y sombra única en el resto', () => {
    for (const overrides of [
      { sleeping: true },
      { sleeping: true, dirty: true },
      { sleeping: true, peeking: true },
      { sleeping: true, peeking: true, dirty: true },
    ]) {
      const charSleeping = renderToStaticMarkup(
        <Creature species="charmander" stage={1} mood={makeMood(overrides)} />,
      )
      expect(charSleeping).toContain('top-[74%]')
      expect(charSleeping).toContain('left-[8%]')
      expect(charSleeping).toContain('top-[89%]')
      expect(charSleeping).toContain('left-[40%]')
      expect(charSleeping).not.toContain('bottom-[6%]')
    }

    const bulbaSleeping = renderToStaticMarkup(
      <Creature
        species="bulbasaur"
        stage={1}
        mood={makeMood({ sleeping: true })}
      />,
    )
    expect(bulbaSleeping).toContain('bottom-[6%]')
  })

  it('ilumina la llama de Charmander de noche y no en el resto de especies', () => {
    const charDay = renderToStaticMarkup(
      <Creature
        species="charmander"
        mood={makeMood({ base: 'happy' })}
        timeOfDay="day"
      />,
    )
    const charNight = renderToStaticMarkup(
      <Creature
        species="charmander"
        mood={makeMood({ base: 'happy' })}
        timeOfDay="night"
      />,
    )
    const bulbaNight = renderToStaticMarkup(
      <Creature
        species="bulbasaur"
        mood={makeMood({ base: 'happy' })}
        timeOfDay="night"
      />,
    )

    expect(charDay).not.toContain('charmander-flame-glow')
    expect(charNight).toContain('charmander-flame-glow')
    expect(charNight).toContain('clip-path:ellipse(')
    expect(bulbaNight).not.toContain('charmander-flame-glow')
  })

  it('renderiza MoodAccents con overflow-visible, gota solo si unhappy, manzana si hungry y combinaciones dormida', () => {
    const dirtyHtml = renderToStaticMarkup(
      <MoodAccents
        species="bulbasaur"
        mood={makeMood({ dirty: true })}
        animated
      />,
    )
    const hungryOnly = renderToStaticMarkup(
      <MoodAccents
        species="squirtle"
        mood={makeMood({ base: 'sad', hungry: true, unhappy: false })}
        animated
      />,
    )
    const unhappyOnly = renderToStaticMarkup(
      <MoodAccents
        species="squirtle"
        mood={makeMood({ base: 'sad', hungry: false, unhappy: true })}
        animated
      />,
    )
    const sleepingCombined = renderToStaticMarkup(
      <MoodAccents
        species="charmander"
        mood={makeMood({
          base: 'sad',
          dirty: true,
          hungry: true,
          unhappy: true,
          sleeping: true,
        })}
        animated
      />,
    )
    const peekingCombined = renderToStaticMarkup(
      <MoodAccents
        species="bulbasaur"
        mood={makeMood({
          base: 'sad',
          dirty: true,
          hungry: true,
          unhappy: true,
          sleeping: true,
          peeking: true,
        })}
        animated
      />,
    )

    expect(dirtyHtml).toContain('overflow-visible')
    expect(dirtyHtml).toContain('data-accent="dirty"')

    expect(hungryOnly).toContain('data-accent="hungry"')
    expect(hungryOnly).not.toContain('data-accent="unhappy"')

    expect(unhappyOnly).toContain('data-accent="unhappy"')
    expect(unhappyOnly).not.toContain('data-accent="hungry"')

    expect(sleepingCombined).toContain('translate(48 39)')
    expect(sleepingCombined).toContain('data-accent="sleeping"')
    expect(sleepingCombined).toContain('data-accent="dirty"')
    expect(sleepingCombined).toContain('data-accent="unhappy"')
    expect(sleepingCombined).toContain('data-accent="hungry"')

    expect(peekingCombined).not.toContain('data-accent="sleeping"')
    expect(peekingCombined).toContain('data-accent="dirty"')
    expect(peekingCombined).toContain('data-accent="unhappy"')
    expect(peekingCombined).toContain('data-accent="hungry"')
  })

  it('omite animaciones cuando animated es false y anima las dos capas de llama + resplandor en Campfire', () => {
    const creatureStatic = renderToStaticMarkup(
      <Creature
        species="bulbasaur"
        stage={1}
        mood={makeMood({ base: 'happy' })}
        animated={false}
      />,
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

  it('renderiza Egg con capas de fogata delante y detrás del huevo, iluminación nocturna y estado apagado', () => {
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
    expect(warming).toContain('data-testid="egg-night-lighting"')

    const backFlameIdx = warming.indexOf('data-layer="back-flame"')
    const eggIdx = warming.indexOf('alt="Huevo de Charmander calentándose"')
    const frontFlameIdx = warming.indexOf('data-layer="front-flame"')
    const logsIdx = warming.indexOf('alt="Fogata encendida"')

    expect(backFlameIdx).toBeGreaterThan(-1)
    expect(backFlameIdx).toBeLessThan(eggIdx)
    expect(eggIdx).toBeLessThan(frontFlameIdx)
    expect(frontFlameIdx).toBeLessThan(logsIdx)

    expect(ready).toContain('alt="Huevo de Squirtle listo para eclosionar"')
    expect(ready).not.toContain('Fogata')
    expect(unlit).toContain('alt="Fogata apagada"')
    expect(unlit).toContain('data-testid="egg-night-lighting"')
  })
})
