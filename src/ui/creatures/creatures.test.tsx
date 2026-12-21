import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import { getCreaturePose } from '../../game/needs.ts'
import type { CreaturePose, Mood, SpeciesId } from '../../game/types.ts'
import {
  BERRY_ASSETS,
  CAMPFIRE_ASSETS,
  EAT_POSE_ASSETS,
  EGGSHELL_ASSETS,
  getBerryAssets,
  getCreatureAsset,
  getEatPoseAssets,
  getEggAsset,
  getEggshellAsset,
  getSpeciesMoodAssets,
  SPONGE_ASSET,
} from './assets.ts'
import {
  Campfire,
  CleanInteraction,
  Creature,
  EatAnimation,
  Egg,
  MoodAccents,
  PetInteraction,
  preloadCareAssets,
  preloadSpeciesAssets,
} from './index.ts'
import { CharmanderSprite } from './CharmanderSprite.tsx'
import {
  CHARMANDER_FLAME,
  extractSpriteCells,
  getCleanDisplayMood,
  getDefaultCreatureCells,
  getEatDisplayMood,
  getEatStartMessage,
  getHitCellsAtPoint,
  getPetDisplayMood,
  HUNGRY_BUBBLE_POSITION,
} from './metadata.ts'

const SPECIES: readonly SpeciesId[] = ['bulbasaur', 'charmander', 'squirtle']
const POSES: readonly CreaturePose[] = [
  'happy',
  'normal',
  'sad',
  'hungry',
  'dirty',
  'sad-dirty',
  'hungry-dirty',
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
  it('resuelve sprites WebP válidos y únicos para las 3 especies × 11 poses', () => {
    for (const species of SPECIES) {
      for (const pose of POSES) {
        const asset = getCreatureAsset(species, 1, pose)
        expect(asset).toContain('.webp')
      }
      expect(getSpeciesMoodAssets(species, 1).length).toBe(POSES.length)
    }
    expect(SPONGE_ASSET).toContain('.webp')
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

  it('precarga cada URL de una especie una sola vez mediante preloadSpeciesAssets y la esponja con preloadCareAssets', () => {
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

    preloadCareAssets()
    preloadCareAssets()
    expect(loadedSrcs).toHaveLength(POSES.length + 1)

    // Precarga de bayas, poses de comer y cáscara de Bulbasaur (2 bayas + 2 poses + 1 cáscara)
    preloadCareAssets('bulbasaur')
    preloadCareAssets('bulbasaur')
    expect(loadedSrcs).toHaveLength(POSES.length + 6)
  })

  it('resuelve sprites WebP de restos de cáscara, bayas y poses de comer para las 3 especies', () => {
    const shells = new Set(SPECIES.map((species) => getEggshellAsset(species)))
    expect(shells.size).toBe(SPECIES.length)
    for (const species of SPECIES) {
      expect(EGGSHELL_ASSETS[species]).toContain('.webp')
      expect(BERRY_ASSETS[species].whole).toContain('.webp')
      expect(getBerryAssets(species).whole).toContain('.webp')
      expect(EAT_POSE_ASSETS[species].bite).toContain('.webp')
      expect(EAT_POSE_ASSETS[species].chew).toContain('.webp')
      expect(getEatPoseAssets(species).bite).not.toBe(
        getEatPoseAssets(species).chew,
      )
    }
    expect(BERRY_ASSETS.bulbasaur.bitten).toContain('.webp')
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
        mood={makeMood({ base: 'sad', dirty: true, unhappy: true })}
      />,
    )

    expect(bulbaHappy).toContain('<img')
    expect(bulbaHappy).toContain('alt="Bulbasaur contento"')
    expect(ivysaur).toContain('alt="Ivysaur tranquilo"')
    expect(charizard).toContain('alt="Charizard triste y sucio"')
    expect(charizard).toContain('data-pose="sad-dirty"')

    const bulbaHungry = renderToStaticMarkup(
      <Creature
        species="bulbasaur"
        stage={1}
        mood={makeMood({ base: 'sad', hungry: true })}
      />,
    )
    const squirtleHungryDirty = renderToStaticMarkup(
      <Creature
        species="squirtle"
        stage={1}
        mood={makeMood({ base: 'sad', hungry: true, dirty: true })}
      />,
    )
    expect(bulbaHungry).toContain('data-pose="hungry"')
    expect(bulbaHungry).toContain('alt="Bulbasaur hambriento"')
    expect(bulbaHungry).toContain('data-accent="hungry"')
    expect(squirtleHungryDirty).toContain('data-pose="hungry-dirty"')
    expect(squirtleHungryDirty).toContain('alt="Squirtle hambriento y sucio"')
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

  it('mueve la llama de Charmander siempre y solo da luz de noche', () => {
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

    const charStatic = renderToStaticMarkup(
      <Creature
        species="charmander"
        mood={makeMood({ base: 'happy' })}
        timeOfDay="night"
        animated={false}
      />,
    )

    for (const html of [charDay, charNight]) {
      expect(html).toContain('data-layer="tail-flame"')
      expect(html).toContain('animate-tail-flame')
    }
    for (const light of ['charmander-ground-light', 'charmander-skin-light']) {
      expect(charDay).not.toContain(light)
      expect(charNight).toContain(light)
      expect(bulbaNight).not.toContain(light)
    }
    expect(bulbaNight).not.toContain('tail-flame')
    expect(charStatic).toContain('data-layer="tail-flame"')
    expect(charStatic).not.toContain('animate-')
  })

  it('recorta la llama y el cuerpo con el mismo contorno en todas las poses', () => {
    for (const pose of POSES) {
      const outline = CHARMANDER_FLAME[pose].outline.join(', ')
      const html = renderToStaticMarkup(
        <CharmanderSprite
          src="charmander.webp"
          alt="Charmander"
          pose={pose}
          isNight={false}
          animated
        />,
      )
      expect(html).toContain(`clip-path:polygon(${outline})`)
      expect(html).toContain(`0% 0%, ${outline}, `)
    }
  })

  it('muestra la manzana si tiene hambre, también dormida, y no añade acentos por tristeza ni suciedad', () => {
    const render = (overrides: Partial<Mood>) =>
      renderToStaticMarkup(
        <MoodAccents
          species="charmander"
          mood={makeMood(overrides)}
          animated
        />,
      )

    expect(render({ base: 'sad', dirty: true, unhappy: true })).toBe('')
    expect(render({ base: 'sad', hungry: true })).toContain(
      'data-accent="hungry"',
    )

    const sleeping = render({
      base: 'sad',
      dirty: true,
      hungry: true,
      unhappy: true,
      sleeping: true,
    })
    expect(sleeping).toContain('overflow-visible')
    expect(sleeping).toContain('translate(48 39)')
    expect(sleeping).toContain('data-accent="sleeping"')
    expect(sleeping).toContain('data-accent="hungry"')

    const peeking = render({
      base: 'sad',
      hungry: true,
      sleeping: true,
      peeking: true,
    })
    expect(peeking).not.toContain('data-accent="sleeping"')
    expect(peeking).toContain('data-accent="hungry"')
  })

  it('coloca la manzana más abajo cuando la criatura está dormida', () => {
    for (const species of SPECIES) {
      const { awake, curled } = HUNGRY_BUBBLE_POSITION[species]
      expect(curled.bottom).toBeLessThan(awake.bottom)
    }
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

describe('Restos de cáscara', () => {
  it('sin restos no se dibuja ninguno', () => {
    const markup = renderToStaticMarkup(
      <Creature species="squirtle" mood={makeMood()} />,
    )

    expect(markup).not.toContain('data-accent="eggshell"')
  })

  it('con restos salen en el suelo, de pie y dormida, en las tres especies', () => {
    for (const species of SPECIES) {
      for (const sleeping of [false, true]) {
        const markup = renderToStaticMarkup(
          <Creature species={species} mood={makeMood({ sleeping })} eggshell />,
        )

        expect(markup).toContain('data-accent="eggshell"')
      }
    }
  })
})

describe('CleanInteraction y PetInteraction', () => {
  it('CleanInteraction muestra esponja, capa sucia si está sucia y control accesible por teclado', () => {
    const dirtyMarkup = renderToStaticMarkup(
      <CleanInteraction
        species="charmander"
        mood={makeMood({ dirty: true })}
        onApply={() => {}}
        onComplete={() => {}}
      />,
    )
    const cleanMarkup = renderToStaticMarkup(
      <CleanInteraction
        species="charmander"
        mood={makeMood({ dirty: false })}
        eggshell
        onApply={() => {}}
        onComplete={() => {}}
      />,
    )

    expect(dirtyMarkup).toContain('data-interaction="clean"')
    expect(dirtyMarkup).toContain('data-layer="sponge"')
    expect(dirtyMarkup).toContain('data-layer="dirty-overlay"')
    expect(dirtyMarkup).toContain('role="slider"')
    expect(dirtyMarkup).toContain(
      'aria-label="Frotar con la esponja para limpiar"',
    )

    expect(cleanMarkup).not.toContain('data-layer="dirty-overlay"')
    expect(cleanMarkup).toContain('data-accent="eggshell"')
  })

  it('PetInteraction muestra la luz guía, control accesible y mantiene la pose sucia si está sucia', () => {
    const cleanMarkup = renderToStaticMarkup(
      <PetInteraction
        species="bulbasaur"
        mood={makeMood({ base: 'normal', dirty: false })}
        onApply={() => {}}
        onComplete={() => {}}
      />,
    )
    const dirtyMarkup = renderToStaticMarkup(
      <PetInteraction
        species="squirtle"
        mood={makeMood({ base: 'sad', hungry: true, dirty: true })}
        onApply={() => {}}
        onComplete={() => {}}
      />,
    )

    expect(cleanMarkup).toContain('data-interaction="pet"')
    expect(cleanMarkup).toContain('data-layer="pet-halo"')
    expect(cleanMarkup).toContain('aria-label="Acariciar la cabeza"')
    expect(cleanMarkup).toContain('data-pose="normal"')

    expect(dirtyMarkup).toContain('data-pose="hungry-dirty"')
  })

  it('EatAnimation renderiza cada especie con su baya inicial y sin botones de saltar', () => {
    for (const species of SPECIES) {
      const markup = renderToStaticMarkup(
        <EatAnimation
          species={species}
          name={species}
          onApply={() => {}}
          onComplete={() => {}}
        />,
      )
      expect(markup).toContain('data-interaction="eat"')
      expect(markup).toContain('data-phase="appear"')
      expect(markup).toContain('data-layer="eat-berry"')
      expect(markup).not.toContain('<button')
    }

    expect(getEatStartMessage('Bulbasaur', 'bulbasaur')).toBe(
      '¡Bulbasaur come una baya Meloc!',
    )
    expect(getEatStartMessage('Charmander', 'charmander')).toBe(
      '¡Charmander come una baya Caoca!',
    )
    expect(getEatStartMessage('Squirtle', 'squirtle')).toBe(
      '¡Squirtle come una baya Aranja!',
    )
    expect(getCreaturePose(getEatDisplayMood('sparkle'))).toBe('happy')
  })

  it('EggshellBits usa el sprite WebP anime de la especie y se oscurece de noche', () => {
    const dayMarkup = renderToStaticMarkup(
      <Creature species="charmander" mood={makeMood()} eggshell />,
    )
    const nightMarkup = renderToStaticMarkup(
      <Creature
        species="charmander"
        mood={makeMood()}
        timeOfDay="night"
        eggshell
      />,
    )

    expect(dayMarkup).toContain('eggshell-charmander')
    expect(dayMarkup).toContain('data-accent="eggshell"')
    expect(dayMarkup).not.toContain('<svg data-accent="eggshell"')
    expect(nightMarkup).toMatch(/eggshell-charmander[^>]*brightness-\[0\.82\]/)
  })

  it('sonríe al celebrar limpiar o al mimar aunque tenga hambre, pero sucia sigue sucia al mimarla', () => {
    const hungryClean = makeMood({ base: 'sad', hungry: true, dirty: false })
    const hungryDirty = makeMood({ base: 'sad', hungry: true, dirty: true })

    expect(getCreaturePose(getCleanDisplayMood(hungryDirty, 'celebrate'))).toBe(
      'happy',
    )
    expect(getCleanDisplayMood(hungryDirty, 'celebrate').hungry).toBe(false)

    expect(
      getCreaturePose(getPetDisplayMood(hungryClean, true, 'petting')),
    ).toBe('happy')
    expect(
      getCreaturePose(getPetDisplayMood(hungryClean, false, 'celebrate')),
    ).toBe('happy')
    expect(getPetDisplayMood(hungryClean, true, 'celebrate').hungry).toBe(false)

    expect(
      getCreaturePose(getPetDisplayMood(hungryDirty, true, 'petting')),
    ).toBe('hungry-dirty')
    expect(
      getCreaturePose(getPetDisplayMood(hungryDirty, true, 'celebrate')),
    ).toBe('hungry-dirty')
  })

  it('solo cuenta progreso de limpieza al frotar sobre la criatura y no en las esquinas', () => {
    const targetCells = getDefaultCreatureCells()
    expect(targetCells.size).toBeGreaterThan(10)

    // Esquinas fuera de la criatura: no deben marcar ninguna celda.
    expect(getHitCellsAtPoint(2, 2, targetCells)).toEqual([])
    expect(getHitCellsAtPoint(98, 5, targetCells)).toEqual([])
    expect(getHitCellsAtPoint(5, 95, targetCells)).toEqual([])
    expect(getHitCellsAtPoint(95, 95, targetCells)).toEqual([])

    // Centro del cuerpo: sí marca celdas objetivo.
    expect(getHitCellsAtPoint(50, 54, targetCells).length).toBeGreaterThan(0)

    // Silueta real en un lienzo de 16×16 con solo la mitad central opaca.
    const rgba = new Uint8ClampedArray(16 * 16 * 4)
    for (let y = 6; y < 12; y++) {
      for (let x = 6; x < 12; x++) {
        rgba[(y * 16 + x) * 4 + 3] = 255
      }
    }
    const sampled = extractSpriteCells(rgba, 16, 16)
    expect(getHitCellsAtPoint(5, 5, sampled)).toEqual([])
    expect(getHitCellsAtPoint(56, 56, sampled).length).toBeGreaterThan(0)
  })
})
