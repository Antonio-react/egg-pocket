import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import { getCreaturePose } from '../../game/needs.ts'
import type { CreaturePose, Mood, SpeciesId, Stage } from '../../game/types.ts'
import {
  BERRY_ASSETS,
  CAMPFIRE_ASSETS,
  EGGSHELL_ASSETS,
  getBerryAssets,
  getCreatureAsset,
  getCreatureLayers,
  getEatCreatureLayers,
  getEatPoseAssets,
  getEggAsset,
  getEggshellAsset,
  getSpeciesMoodAssets,
  LAYERED_CREATURE_ASSETS,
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
  SadTears,
} from './index.ts'
import { BulbasaurVine } from './BulbasaurVines.tsx'
import { CharmanderSprite } from './CharmanderSprite.tsx'
import {
  CHARMANDER_EAT_FLAME,
  CHARMANDER_FLAME,
  type CharmanderEatPoseKey,
  EAT_MESSAGE_DONE,
  extractSpriteCells,
  BULBASAUR_EAT_VINES,
  getBulbasaurEatVines,
  getCleanDisplayMood,
  getCreatureTearsPosition,
  getDefaultCreatureCells,
  getEatCrumbs,
  getEatDisplayMood,
  getEatPhasesForSpecies,
  getEatStartMessage,
  getHitCellsAtPoint,
  getHungryBubblePosition,
  getLayeredHeldBerrySrc,
  getPetDisplayMood,
  getPetDoneMessage,
  getSleepingZzzOrigin,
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

  it('usa la fase 1 como respaldo visual en fases aún sin arte y capas en Ivysaur, Charmeleon y Wartortle', () => {
    for (const species of SPECIES) {
      for (const pose of POSES) {
        const baby = getCreatureAsset(species, 1, pose)
        if (species === 'bulbasaur') {
          expect(getCreatureAsset(species, 2, pose)).toContain('ivysaur-body-')
          expect(getCreatureLayers(species, 2, pose)).not.toBeNull()
        } else if (species === 'charmander') {
          expect(getCreatureAsset(species, 2, pose)).toContain(
            'charmeleon-body-',
          )
          expect(getCreatureLayers(species, 2, pose)).not.toBeNull()
        } else if (species === 'squirtle') {
          expect(getCreatureAsset(species, 2, pose)).toContain(
            'wartortle-body-',
          )
          expect(getCreatureLayers(species, 2, pose)).not.toBeNull()
        } else {
          expect(getCreatureAsset(species, 2, pose)).toBe(baby)
          expect(getCreatureLayers(species, 2, pose)).toBeNull()
        }
        expect(getCreatureAsset(species, 3, pose)).toBe(baby)
      }
    }
  })

  it('compone las 11 poses, la baya mordida y el cuerpo comiendo de Charmeleon por capas', () => {
    const normal = renderToStaticMarkup(
      <Creature species="charmander" stage={2} mood={makeMood()} />,
    )
    expect(normal).toContain('data-layered="true"')
    expect(normal).toContain('charmeleon-body-standing')
    expect(normal).toContain('data-layer="tail-flame"')
    expect(normal).not.toContain('data-layer="creature-face"')
    expect(normal).not.toContain('data-layer="creature-mud"')

    const nightSadDirty = renderToStaticMarkup(
      <Creature
        species="charmander"
        stage={2}
        mood={makeMood({ base: 'sad', unhappy: true, dirty: true })}
        timeOfDay="night"
      />,
    )
    expect(nightSadDirty).toContain('charmeleon-body-worried')
    expect(nightSadDirty).toContain('charmeleon-mud-worried')
    expect(nightSadDirty).toContain('data-layer="creature-tears"')
    expect(nightSadDirty).toContain('data-testid="charmander-ground-light"')
    expect(nightSadDirty).toContain('data-testid="charmander-skin-light"')

    const peekingDirty = renderToStaticMarkup(
      <Creature
        species="charmander"
        stage={2}
        mood={makeMood({ sleeping: true, peeking: true, dirty: true })}
      />,
    )
    expect(peekingDirty).toContain('charmeleon-body-sleeping')
    expect(peekingDirty).toContain('charmeleon-face-peeking')
    expect(peekingDirty).toContain('charmeleon-mud-sleeping')

    const holdBite = getEatCreatureLayers('charmander', 2, 'bite', true, true)
    expect(holdBite?.body).toContain('charmeleon-body-eating')
    expect(holdBite?.face).toContain('charmeleon-face-eat-bite')
    expect(holdBite?.mud).toContain('charmeleon-mud-eating')
    expect(holdBite?.hands).toContain('charmeleon-hands-eating-dirty')
    const holdClean = getEatCreatureLayers('charmander', 2, 'bite', false, true)
    expect(holdClean?.hands).toMatch(/charmeleon-hands-eating(?!-dirty)/)

    const noBerryChew = getEatCreatureLayers(
      'charmander',
      2,
      'chew',
      true,
      false,
    )
    expect(noBerryChew?.body).toContain('charmeleon-body-standing')
    expect(noBerryChew?.face).toContain('charmeleon-face-eat-chew')
    expect(noBerryChew?.mud).toContain('charmeleon-mud-standing')
    expect(noBerryChew?.hands).toBeUndefined()

    expect(getBerryAssets('charmander').bitten).toContain(
      'berry-charmander-bitten',
    )
    expect(getBerryAssets('charmander').last).toContain('berry-charmander-last')
  })

  it('separa la llama de Charmeleon sin cortar las garras y solapa el hueco del cuerpo en la cola', () => {
    const standing = renderToStaticMarkup(
      <CharmanderSprite
        src="body.webp"
        alt="Charmeleon"
        pose="normal"
        stage={2}
        isNight={false}
        animated={false}
      />,
    )
    expect(standing).toContain('79.4% 31%')
    expect(standing).toContain('75.5% 45%')
    // El recorte de la llama y el hueco del cuerpo usan polígonos distintos para solaparse en la cola.
    expect(standing).toContain('82.8% 63.5%')
    expect(standing).toContain('84.5% 58.3%')
    expect(standing).toContain('87% 63.5%')

    const sad = renderToStaticMarkup(
      <CharmanderSprite
        src="worried.webp"
        alt="Charmeleon triste"
        pose="sad"
        stage={2}
        isNight={false}
        animated={false}
      />,
    )
    expect(sad).toContain('82.8% 63.5%')
    expect(sad).toContain('84.5% 58.3%')
    expect(sad).toContain('79.5% 63.5%')

    const baby = renderToStaticMarkup(
      <CharmanderSprite
        src="baby.webp"
        alt="Charmander"
        pose="normal"
        stage={1}
        isNight={false}
        animated={false}
      />,
    )
    expect(baby).not.toContain('84.5% 58.3%')
  })

  it('en Charmeleon conserva el giro de la baya al subir y usa los 3 dibujos de la baya Caoca', () => {
    const appear = renderToStaticMarkup(
      <EatAnimation
        species="charmander"
        stage={2}
        name="Charmeleon"
        onApply={() => {}}
        onComplete={() => {}}
      />,
    )
    expect(appear).toContain('--berry-rotate:175deg')
    expect(appear).toContain('berry-charmander-whole')

    const berries = getBerryAssets('charmander')
    expect(getLayeredHeldBerrySrc('bite1', berries)).toContain(
      'berry-charmander-whole',
    )
    expect(getLayeredHeldBerrySrc('chew1', berries)).toContain(
      'berry-charmander-bitten',
    )
    expect(getLayeredHeldBerrySrc('bite2', berries)).toContain(
      'berry-charmander-last',
    )
    expect(getLayeredHeldBerrySrc('chew2', berries)).toBeNull()
  })

  it('en Charmeleon, las miguitas caen desde la baya sin pasar por los ojos', () => {
    const crumbs = getEatCrumbs('charmander', 2)
    expect(crumbs).toHaveLength(4)
    for (const crumb of crumbs) {
      expect(crumb.y).toBeGreaterThan(35)
      expect(crumb.dy).toBeGreaterThan(0)
    }
  })

  it('compone las 11 poses, la baya mordida y el cuerpo comiendo de Wartortle por capas', () => {
    const normal = renderToStaticMarkup(
      <Creature species="squirtle" stage={2} mood={makeMood()} />,
    )
    expect(normal).toContain('data-layered="true"')
    expect(normal).toContain('wartortle-body-standing')
    expect(normal).not.toContain('data-layer="creature-face"')
    expect(normal).not.toContain('data-layer="creature-mud"')

    const sadDirty = renderToStaticMarkup(
      <Creature
        species="squirtle"
        stage={2}
        mood={makeMood({ base: 'sad', unhappy: true, dirty: true })}
      />,
    )
    expect(sadDirty).toContain('wartortle-body-worried')
    expect(sadDirty).toContain('wartortle-mud-worried')
    expect(sadDirty).toContain('data-layer="creature-tears"')
    expect(sadDirty).toContain('tears-left')
    expect(sadDirty).toContain('tears-right')

    const peekingDirty = renderToStaticMarkup(
      <Creature
        species="squirtle"
        stage={2}
        mood={makeMood({ sleeping: true, peeking: true, dirty: true })}
      />,
    )
    expect(peekingDirty).toContain('wartortle-body-sleeping')
    expect(peekingDirty).toContain('wartortle-face-peeking')
    expect(peekingDirty).toContain('wartortle-mud-sleeping')

    const holdBite = getEatCreatureLayers('squirtle', 2, 'bite', true, true)
    expect(holdBite?.body).toContain('wartortle-body-eating')
    expect(holdBite?.face).toContain('wartortle-face-eat-bite')
    expect(holdBite?.mud).toContain('wartortle-mud-eating')
    expect(holdBite?.hands).toContain('wartortle-hands-eating-dirty')
    const holdClean = getEatCreatureLayers('squirtle', 2, 'bite', false, true)
    expect(holdClean?.hands).toMatch(/wartortle-hands-eating(?!-dirty)/)

    const noBerryChew = getEatCreatureLayers('squirtle', 2, 'chew', true, false)
    expect(noBerryChew?.body).toContain('wartortle-body-standing')
    expect(noBerryChew?.face).toContain('wartortle-face-eat-chew')
    expect(noBerryChew?.mud).toContain('wartortle-mud-standing')
    expect(noBerryChew?.hands).toBeUndefined()

    expect(getBerryAssets('squirtle').bitten).toContain('berry-squirtle-bitten')
    expect(getBerryAssets('squirtle').last).toContain('berry-squirtle-last')
  })

  it('en Wartortle usa los 3 dibujos de la baya Aranja y conserva --berry-rotate al subir', () => {
    const appear = renderToStaticMarkup(
      <EatAnimation
        species="squirtle"
        stage={2}
        name="Wartortle"
        onApply={() => {}}
        onComplete={() => {}}
      />,
    )
    expect(appear).toContain('--berry-rotate:0deg')
    expect(appear).toContain('berry-squirtle-whole')

    const berries = getBerryAssets('squirtle')
    expect(getLayeredHeldBerrySrc('bite1', berries)).toContain(
      'berry-squirtle-whole',
    )
    expect(getLayeredHeldBerrySrc('chew1', berries)).toContain(
      'berry-squirtle-bitten',
    )
    expect(getLayeredHeldBerrySrc('bite2', berries)).toContain(
      'berry-squirtle-last',
    )
    expect(getLayeredHeldBerrySrc('chew2', berries)).toBeNull()
  })

  it('en Wartortle, las miguitas caen desde la baya sin pasar por los ojos', () => {
    const crumbs = getEatCrumbs('squirtle', 2)
    expect(crumbs).toHaveLength(4)
    for (const crumb of crumbs) {
      expect(crumb.y).toBeGreaterThan(42)
      expect(crumb.dy).toBeGreaterThan(0)
    }
  })

  it('compone las 11 poses y las 3 caras de comer de Ivysaur por capas con lágrimas reutilizables', () => {
    const normal = renderToStaticMarkup(
      <Creature species="bulbasaur" stage={2} mood={makeMood()} />,
    )
    expect(normal).toContain('data-layered="true"')
    expect(normal).toContain('ivysaur-body-standing')
    expect(normal).not.toContain('data-layer="creature-face"')
    expect(normal).not.toContain('data-layer="creature-mud"')
    expect(normal).not.toContain('data-layer="creature-tears"')

    const happy = renderToStaticMarkup(
      <Creature
        species="bulbasaur"
        stage={2}
        mood={makeMood({ base: 'happy' })}
      />,
    )
    expect(happy).toContain('ivysaur-face-happy')

    const dirty = renderToStaticMarkup(
      <Creature
        species="bulbasaur"
        stage={2}
        mood={makeMood({ dirty: true })}
      />,
    )
    expect(dirty).toContain('ivysaur-face-dirty')
    expect(dirty).toContain('ivysaur-mud-standing')

    const sadDirty = renderToStaticMarkup(
      <Creature
        species="bulbasaur"
        stage={2}
        mood={makeMood({ base: 'sad', unhappy: true, dirty: true })}
      />,
    )
    expect(sadDirty).toContain('ivysaur-body-worried')
    expect(sadDirty).toContain('ivysaur-mud-worried')
    expect(sadDirty).toContain('data-layer="creature-tears"')
    // Las lágrimas son las del bebé: dos dibujos, uno por ojo.
    expect(sadDirty).toContain('tears-left')
    expect(sadDirty).toContain('tears-right')

    const peekingDirty = renderToStaticMarkup(
      <Creature
        species="bulbasaur"
        stage={2}
        mood={makeMood({ sleeping: true, peeking: true, dirty: true })}
      />,
    )
    expect(peekingDirty).toContain('ivysaur-body-sleeping')
    expect(peekingDirty).toContain('ivysaur-face-peeking')
    expect(peekingDirty).toContain('ivysaur-mud-sleeping')

    const eatBite = getEatCreatureLayers('bulbasaur', 2, 'bite', true)
    expect(eatBite?.body).toContain('ivysaur-body-standing')
    expect(eatBite?.face).toContain('ivysaur-face-eat-bite')
    expect(eatBite?.mud).toContain('ivysaur-mud-standing')

    const eatChew = getEatCreatureLayers('bulbasaur', 2, 'chew', false)
    expect(eatChew?.face).toContain('ivysaur-face-eat-chew')
    expect(eatChew?.mud).toBeUndefined()

    const vines = getBulbasaurEatVines(2)
    expect(vines.berryHold.y).toBeLessThan(vines.berryGround.y)
  })

  it('cada evolución por capas tiene sus lágrimas, una por ojo y dentro del cuadro', () => {
    for (const species of SPECIES) {
      for (const stage of [2, 3] as const) {
        const layered = LAYERED_CREATURE_ASSETS[species]?.[stage]
        const tears = getCreatureTearsPosition(species, stage)
        expect(tears === null, `${species} ${stage}`).toBe(
          layered === undefined,
        )
        if (tears === null) continue

        for (const { left, top, width } of [tears.left, tears.right]) {
          expect(left).toBeGreaterThanOrEqual(0)
          expect(top).toBeGreaterThanOrEqual(0)
          expect(left + width).toBeLessThanOrEqual(100)
        }
        expect(tears.left.left + tears.left.width).toBeLessThan(
          tears.right.left,
        )
      }
    }
  })

  it('las lágrimas son decorativas y de noche se oscurecen como el cuerpo', () => {
    const render = (timeOfDay: 'day' | 'night') =>
      renderToStaticMarkup(
        <SadTears species="bulbasaur" stage={2} timeOfDay={timeOfDay} />,
      )
    expect(render('day')).toContain('aria-hidden="true"')
    expect(render('day')).not.toContain('brightness')
    expect(render('night').match(/brightness/g)).toHaveLength(1)
    expect(
      renderToStaticMarkup(<SadTears species="bulbasaur" stage={1} />),
    ).toBe('')
  })

  it('los látigos de Ivysaur llegan al capullo seguidos, sin pico ni escalón', () => {
    const { near, far, outlineWidth, fillWidth } = getBulbasaurEatVines(2)
    // El capullo está dibujado para el grosor por defecto: con otro, sale un escalón.
    expect([outlineWidth, fillWidth]).toEqual([undefined, undefined])

    for (const path of [near, far].flatMap((vine) => [
      vine.ground,
      vine.hold,
      vine.holdSway,
    ])) {
      const [controlX, controlY, bendX, bendY, tipX, tipY] = (
        path.match(/-?[\d.]+/g) ?? []
      )
        .map(Number)
        .slice(-6)
      // El capullo es recto y mide 10: el tramo recto del final no puede ser más corto.
      expect(Math.hypot(tipX - bendX, tipY - bendY), path).toBeGreaterThan(10)
      const curve = Math.atan2(bendY - controlY, bendX - controlX)
      const tip = Math.atan2(tipY - bendY, tipX - bendX)
      expect(Math.abs(Math.sin(curve - tip)), path).toBeLessThan(0.07)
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
    let decodeCalls = 0
    class MockImage {
      set src(value: string) {
        loadedSrcs.push(value)
      }
      decode() {
        decodeCalls += 1
        return Promise.resolve()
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

    // Precarga de bayas, poses de comer limpias/sucias y cáscara de Bulbasaur
    // (3 bayas + 2 poses limpias + 2 sucias + happyDirty + 1 cáscara = 9)
    preloadCareAssets('bulbasaur')
    preloadCareAssets('bulbasaur')
    expect(loadedSrcs).toHaveLength(POSES.length + 10)

    // Cada imagen se descarga y además se prepara para pintarse (decode), una sola vez.
    expect(decodeCalls).toBe(loadedSrcs.length)
  })

  it('no rompe la precarga si el navegador no puede preparar una imagen', async () => {
    // Si la precarga no captura el error, Vitest falla por «Unhandled Rejection».
    let decodeCalls = 0
    class FailingImage {
      set src(_value: string) {}
      decode() {
        decodeCalls += 1
        return Promise.reject(new Error('decode failed'))
      }
    }
    globalThis.Image = FailingImage as unknown as typeof Image

    expect(() => preloadCareAssets('charmander')).not.toThrow()
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(decodeCalls).toBeGreaterThan(0)
  })

  it('resuelve sprites WebP de restos de cáscara, bayas y poses de comer (limpias y sucias) para las 3 especies', () => {
    const shells = new Set(SPECIES.map((species) => getEggshellAsset(species)))
    expect(shells.size).toBe(SPECIES.length)
    for (const species of SPECIES) {
      expect(EGGSHELL_ASSETS[species]).toContain('.webp')
      expect(BERRY_ASSETS[species].whole).toContain('.webp')
      expect(getBerryAssets(species).whole).toContain('.webp')
      const eatAssets = getEatPoseAssets(species)
      expect(eatAssets.bite).toContain('.webp')
      expect(eatAssets.chew).toContain('.webp')
      expect(eatAssets.biteDirty).toContain('.webp')
      expect(eatAssets.chewDirty).toContain('.webp')
      expect(eatAssets.happyDirty).toContain('.webp')
      expect(eatAssets.bite).not.toBe(eatAssets.chew)
      expect(eatAssets.bite).not.toBe(eatAssets.biteDirty)
      if (species !== 'bulbasaur') {
        expect(eatAssets.bite2).toContain('.webp')
        expect(eatAssets.chew2).toContain('.webp')
        expect(eatAssets.bite2Dirty).toContain('.webp')
        expect(eatAssets.chew2Dirty).toContain('.webp')
      }
    }
    expect(BERRY_ASSETS.bulbasaur.bitten).toContain('.webp')
    expect(BERRY_ASSETS.bulbasaur.last).toContain('.webp')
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

  it('en Ivysaur, ni las «z» ni la manzana tapan la hoja de la izquierda', () => {
    // En % de su dibujo: la punta de la hoja está en x = 6 y su parte más alta, en y = 21.
    const { awake, curled } = getHungryBubblePosition('bulbasaur', 2)
    for (const { right } of [awake, curled]) {
      expect(100 - right).toBeLessThan(6)
    }
    // Las «z» van en un lienzo de 128. La pequeña acaba en su origen, más medio trazo y
    // lo que baja al aparecer.
    const lowestZ = getSleepingZzzOrigin('bulbasaur', 2).y + 1.05 + 3
    expect((lowestZ / 128) * 100).toBeLessThan(21)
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

  it('EatAnimation renderiza cada especie con su baya inicial, mantiene la suciedad y usa textos actualizados', () => {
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
      expect(markup).toContain('data-dirty="false"')
      expect(markup).toContain('data-layer="eat-berry"')
      expect(markup).not.toContain('<button')

      const dirtyMarkup = renderToStaticMarkup(
        <EatAnimation
          species={species}
          name={species}
          mood={makeMood({ dirty: true, base: 'sad', hungry: true })}
          onApply={() => {}}
          onComplete={() => {}}
        />,
      )
      expect(dirtyMarkup).toContain('data-dirty="true"')
      expect(dirtyMarkup).toContain('data-pose="dirty"')

      const phases = getEatPhasesForSpecies(species)
      const biteCount = phases.filter((p) => p.startsWith('bite')).length
      expect(biteCount).toBeGreaterThanOrEqual(2)
      expect(phases[phases.length - 1]).toBe('sparkle')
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
    expect(EAT_MESSAGE_DONE).toBe('¡Qué rica!')
    expect(getPetDoneMessage('Squirtle')).toBe('¡Qué feliz está Squirtle!')
    expect(getPetDoneMessage('Bulbasaur')).toBe('¡Qué feliz está Bulbasaur!')

    expect(getCreaturePose(getEatDisplayMood('sparkle'))).toBe('happy')
    expect(getCreaturePose(getEatDisplayMood('appear', true))).toBe('dirty')
    expect(getEatDisplayMood('sparkle', true).dirty).toBe(true)

    const eatFlameKeys: CharmanderEatPoseKey[] = [
      'bite',
      'chew',
      'bite2',
      'chew2',
      'biteDirty',
      'chewDirty',
      'bite2Dirty',
      'chew2Dirty',
      'happyDirty',
    ]
    for (const key of eatFlameKeys) {
      const cut = CHARMANDER_EAT_FLAME[key]
      expect(cut.outline.length).toBeGreaterThanOrEqual(6)
      const html = renderToStaticMarkup(
        <CharmanderSprite
          src="eat.webp"
          alt="Charmander"
          pose="normal"
          flameCut={cut}
          isNight
          animated
        />,
      )
      expect(html).toContain('data-layer="tail-flame"')
      expect(html).toContain('charmander-skin-light')
    }

    const charmanderNightEat = renderToStaticMarkup(
      <EatAnimation
        species="charmander"
        name="Charmander"
        timeOfDay="night"
        onApply={() => {}}
        onComplete={() => {}}
      />,
    )
    expect(charmanderNightEat).toContain('data-layer="tail-flame"')
    expect(charmanderNightEat).toContain('charmander-ground-light')
  })

  describe('látigos cepa de Bulbasaur al comer', () => {
    const { near, far, berryGround, berryHold, berrySize } = BULBASAUR_EAT_VINES

    /** Letras de los comandos de un recorrido SVG, p. ej. «MCCC». */
    function commandsOf(d: string): string {
      return d.replace(/[^A-Za-z]/g, '')
    }

    /** Último punto de un recorrido SVG (la punta del látigo). */
    function tipOf(d: string): { x: number; y: number } {
      const numbers = d.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? []
      return { x: numbers[numbers.length - 2], y: numbers[numbers.length - 1] }
    }

    function distance(
      a: { x: number; y: number },
      b: { x: number; y: number },
    ) {
      return Math.hypot(a.x - b.x, a.y - b.y)
    }

    it('el de delante nace bajo el bulbo y el de detrás, escondido dentro de la cabeza, sin corte recto', () => {
      expect(near.origin).toEqual({ x: 80, y: 56 })
      expect(near.linecap).toBe('round')
      // Dentro de la cabeza: su borde izquierdo está en x ≈ 8 a esta altura.
      expect(far.origin).toEqual({ x: 22, y: 45 })
      expect(far.origin.x).toBeGreaterThan(8)
      expect(far.linecap).toBe('round')
      for (const vine of [near, far]) {
        for (const d of [vine.ground, vine.hold, vine.holdSway]) {
          expect(d.startsWith(`M ${vine.origin.x} ${vine.origin.y} `)).toBe(
            true,
          )
        }
      }
    })

    it('cada látigo es una sola línea con los mismos comandos en todas sus posturas, para poder animar entre ellas', () => {
      for (const vine of [near, far]) {
        const commands = commandsOf(vine.ground)
        // Acaba en un tramo recto, donde va el capullo (que es recto).
        expect(commands).toMatch(/^MC+L$/)
        expect(commandsOf(vine.hold)).toBe(commands)
        expect(commandsOf(vine.holdSway)).toBe(commands)
      }
    })

    it('las puntas llegan a la baya, en el suelo y en la boca, sin pasar de largo', () => {
      const radius = berrySize / 2
      for (const vine of [near, far]) {
        expect(distance(tipOf(vine.ground), berryGround)).toBeLessThan(radius)
        expect(distance(tipOf(vine.hold), berryHold)).toBeLessThan(radius)
        expect(distance(tipOf(vine.holdSway), berryHold)).toBeLessThan(radius)
      }
      // La sujetan por abajo, uno por cada lado, como dos manos.
      for (const vine of [near, far]) {
        expect(tipOf(vine.hold).y).toBeGreaterThan(berryHold.y)
        expect(tipOf(vine.ground).y).toBeGreaterThan(berryGround.y)
      }
      expect(tipOf(near.hold).x).toBeGreaterThan(berryHold.x)
      expect(tipOf(far.hold).x).toBeLessThan(berryHold.x)
    })

    it('al subir la baya, la parte de abajo de los dos látigos sube lo mismo que ella: ni se retuercen ni se van hacia delante', () => {
      const numbersOf = (d: string) =>
        (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)
      const dx = berryHold.x - berryGround.x
      const dy = berryHold.y - berryGround.y
      for (const vine of [near, far]) {
        // Los 3 últimos puntos: último control de la curva, final de la curva y punta.
        const ground = numbersOf(vine.ground).slice(-6)
        const hold = numbersOf(vine.hold).slice(-6)
        for (let i = 0; i < 6; i += 2) {
          expect(hold[i] - ground[i]).toBe(dx)
          expect(hold[i + 1] - ground[i + 1]).toBe(dy)
        }
      }
    })

    it('la baya sube desde el suelo hasta la boca', () => {
      expect(berryHold.y).toBeLessThan(berryGround.y)
    })

    it('en la boca, la parte de arriba de la baya toca la boca abierta: no está a la altura del ojo ni de la nariz', () => {
      // Boca abierta de `bulbasaur-eat-bite.webp`, medida sobre una cuadrícula.
      const mouthTop = 63
      const mouthBottom = 71
      expect(berryHold).toEqual({ x: 21, y: 71 })
      // La parte de arriba de la baya entra en la boca…
      expect(berryHold.y - berrySize / 2).toBeLessThan(mouthTop)
      // …y el centro no queda por encima de la boca (antes estaba en 63, en la nariz).
      expect(berryHold.y).toBeGreaterThanOrEqual(mouthBottom)
    })

    it('los dos látigos sujetan la baya en espejo, a la misma altura', () => {
      expect(tipOf(near.hold).y).toBe(tipOf(far.hold).y)
      expect(tipOf(near.ground).y).toBe(tipOf(far.ground).y)
    })

    it('el de detrás se oculta con la silueta del dibujo de la postura, para asomar por el borde de la cabeza', () => {
      const hidden = renderToStaticMarkup(
        <BulbasaurVine
          vine={far}
          stage="hold"
          side="far"
          hideBehindSrc="bulbasaur-eat-bite.webp"
        />,
      )
      expect(hidden).toContain('<mask id="bulbasaur-vine-mask-far"')
      expect(hidden).toContain('href="bulbasaur-eat-bite.webp"')
      expect(hidden).toContain('mask="url(#bulbasaur-vine-mask-far)"')
      // Solo tapa la parte de arriba (la cabeza): abajo, el látigo va delante.
      expect(hidden).toMatch(/<clipPath[^>]*><rect[^>]*height="68"/)
      // Sin dibujo, no hay máscara (el de delante va siempre por delante).
      const visible = renderToStaticMarkup(
        <BulbasaurVine vine={near} stage="hold" side="near" />,
      )
      expect(visible).not.toContain('<mask')
      expect(visible).not.toContain('mask="url(')
    })

    it('el recuadro del SVG contiene el látigo entero: de noche lleva un filtro y Safari corta lo que se sale', () => {
      for (const [side, vine] of [
        ['near', near],
        ['far', far],
      ] as const) {
        const markup = renderToStaticMarkup(
          <BulbasaurVine
            vine={vine}
            stage="hold"
            side={side}
            timeOfDay="night"
          />,
        )
        const [x, y, width, height] = (
          markup.match(/^<svg[^>]*viewBox="([^"]*)"/)?.[1] ?? ''
        )
          .split(' ')
          .map(Number)
        // Una curva nunca se sale de sus puntos; se suma el grosor del capullo.
        const margin = 4
        for (const d of [vine.ground, vine.hold, vine.holdSway]) {
          const numbers = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)
          const xs = numbers.filter((_, index) => index % 2 === 0)
          const ys = numbers.filter((_, index) => index % 2 === 1)
          expect(Math.min(...xs) - margin).toBeGreaterThanOrEqual(x)
          expect(Math.max(...xs) + margin).toBeLessThanOrEqual(x + width)
          expect(Math.min(...ys) - margin).toBeGreaterThanOrEqual(y)
          expect(Math.max(...ys) + margin).toBeLessThanOrEqual(y + height)
        }
        // El recuadro crece lo mismo que el viewBox: el látigo no cambia de sitio ni de tamaño.
        expect([x, y, width, height]).toEqual([-30, -30, 160, 160])
        expect(markup).toMatch(
          /^<svg[^>]*class="[^"]*-inset-\[30%\] h-\[160%\] w-\[160%\]/,
        )
      }
    })
    it('la cola del capullo cabe en el tramo recto del final: si es más larga, asoma como un pico en el doblez', () => {
      const markup = renderToStaticMarkup(
        <BulbasaurVine vine={far} stage="hold" side="far" />,
      )
      const refX = Number(markup.match(/refX="([^"]*)"/)?.[1])
      const tailX = Number(
        markup.match(/<marker[^>]*><path d="M (-?[\d.]+)/)?.[1],
      )
      const tailLength = refX - tailX
      expect(tailLength).toBeGreaterThan(0)
      for (const vine of [near, far]) {
        for (const d of [vine.ground, vine.hold, vine.holdSway]) {
          const [x1, y1, x2, y2] = (d.match(/-?\d+(\.\d+)?/g) ?? [])
            .map(Number)
            .slice(-4)
          expect(tailLength).toBeLessThanOrEqual(Math.hypot(x2 - x1, y2 - y1))
        }
      }
    })
    // Dónde acaba la línea del borde de la cara en los dibujos de comer, a la altura
    // en la que la cabeza deja de ocultar el látigo. Se mide en cada evolución.
    const FACE_OUTLINE_X: Partial<Record<Stage, number>> = {
      1: 7, // Bulbasaur, a la altura 58: la línea va de 6 a 7.
      2: 9, // Ivysaur, a la altura 60: la línea va de 8 a 9.
    }
    // Salen solas todas las que ya tienen dibujos de comer: Bulbasaur y las que van por capas.
    const EAT_VINES_BY_EVOLUTION = ([1, 2, 3] as const)
      .filter(
        (stage) =>
          stage === 1 ||
          getEatCreatureLayers('bulbasaur', stage, 'bite', false),
      )
      .map((stage) => ({
        name: ['Bulbasaur', 'Ivysaur', 'Venusaur'][stage - 1],
        vines: getBulbasaurEatVines(stage),
        hideBehindMaxY: getBulbasaurEatVines(stage).hideBehindMaxY ?? 58,
        faceOutlineX: FACE_OUTLINE_X[stage],
      }))

    it.each(EAT_VINES_BY_EVOLUTION)(
      '$name tiene sus propios látigos y la medida de su cara',
      ({ name, vines, faceOutlineX }) => {
        expect(faceOutlineX, 'falta en FACE_OUTLINE_X').toBeDefined()
        if (name !== 'Bulbasaur') expect(vines).not.toBe(BULBASAUR_EAT_VINES)
      },
    )

    it.each(EAT_VINES_BY_EVOLUTION)(
      '$name: la curva entra en el capullo en su misma dirección; si llega torcida, el doblez queda en pico',
      ({ vines }) => {
        for (const vine of [vines.near, vines.far]) {
          for (const d of [vine.ground, vine.hold, vine.holdSway]) {
            // Los 3 últimos puntos: último control de la curva, final de la curva y punta.
            const [controlX, controlY, bendX, bendY, tipX, tipY] = (
              d.match(/-?\d+(\.\d+)?/g) ?? []
            )
              .map(Number)
              .slice(-6)
            const curve = Math.atan2(bendY - controlY, bendX - controlX)
            const tip = Math.atan2(tipY - bendY, tipX - bendX)
            expect(Math.abs(Math.sin(curve - tip)), d).toBeLessThan(0.07)
            // Y con sitio para doblar: en menos, la curva es tan cerrada que parece un pico.
            expect(
              Math.hypot(bendX - controlX, bendY - controlY),
              d,
            ).toBeGreaterThan(10)
          }
        }
      },
    )

    it.each(EAT_VINES_BY_EVOLUTION)(
      '$name: el látigo de detrás ya está fuera de la cara cuando deja de ocultarse; si no, le corta un trozo',
      ({ vines: { far }, hideBehindMaxY, faceOutlineX = Number.NaN }) => {
        const halfWidth = 3.9 / 2
        for (const d of [far.ground, far.hold, far.holdSway]) {
          const [x0, y0, x1, y1, x2, y2, x3, y3] = (
            d.match(/-?\d+(\.\d+)?/g) ?? []
          ).map(Number)
          const pointAt = (
            t: number,
            a: number,
            b: number,
            c: number,
            e: number,
          ) =>
            (1 - t) ** 3 * a +
            3 * (1 - t) ** 2 * t * b +
            3 * (1 - t) * t ** 2 * c +
            t ** 3 * e
          let t = 0
          while (t < 1 && pointAt(t, y0, y1, y2, y3) < hideBehindMaxY)
            t += 0.001
          expect(pointAt(t, x0, x1, x2, x3) + halfWidth, d).toBeLessThan(
            faceOutlineX,
          )
        }
      },
    )

    // La punta es la misma pieza para todos los látigos, también los de sus evoluciones.
    it.each(['near', 'far'] as const)(
      'la punta del látigo (%s) es redonda: cabe entera en su caja y no tiene esquinas',
      (side) => {
        const markup = renderToStaticMarkup(
          <BulbasaurVine
            vine={BULBASAUR_EAT_VINES[side]}
            stage="hold"
            side={side}
          />,
        )
        const marker = markup.match(/<marker.*?<\/marker>/s)?.[0] ?? ''
        const [x, y, width, height] = (
          marker.match(/viewBox="([^"]*)"/)?.[1] ?? ''
        )
          .split(' ')
          .map(Number)
        const [, outline, strokeWidth] =
          marker.match(
            /<path d="([^"]*)" fill="none"[^>]*stroke-width="([^"]*)"/,
          ) ?? []
        const numbers = (outline.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)
        const points = Array.from({ length: numbers.length / 2 }, (_, i) => ({
          x: numbers[i * 2],
          y: numbers[i * 2 + 1],
        }))
        expect(points).toHaveLength(13)

        // Lo que se sale de la caja se corta en recto, así que cuenta también el borde.
        const half = Number(strokeWidth) / 2
        const xs = points.map((point) => point.x)
        const ys = points.map((point) => point.y)
        expect(Math.max(...xs) + half).toBeLessThanOrEqual(x + width)
        expect(Math.min(...xs)).toBeGreaterThanOrEqual(x)
        expect(Math.min(...ys) - half).toBeGreaterThanOrEqual(y)
        expect(Math.max(...ys) + half).toBeLessThanOrEqual(y + height)
        // La caja y su tamaño crecen a la vez: si no, la punta cambia de tamaño.
        expect(marker).toContain(`markerWidth="${width}"`)
        expect(marker).toContain(`markerHeight="${height}"`)

        // Donde se juntan dos curvas, la segunda sigue la dirección de la primera.
        for (let i = 3; i < points.length - 1; i += 3) {
          const [before, joint, after] = points.slice(i - 1, i + 2)
          const enter = Math.atan2(joint.y - before.y, joint.x - before.x)
          const leave = Math.atan2(after.y - joint.y, after.x - joint.x)
          expect(Math.abs(Math.sin(leave - enter))).toBeLessThan(0.07)
          expect(Math.cos(leave - enter)).toBeGreaterThan(0)
        }
      },
    )

    it.each<Stage>([1, 2])(
      'en la fase %i las miguitas salen de la baya y caen, sin pasar por la cara',
      (stage) => {
        const { berryHold, berrySize } = getBulbasaurEatVines(stage)
        const crumbs = getEatCrumbs('bulbasaur', stage)
        expect(crumbs).toHaveLength(4)
        for (const crumb of crumbs) {
          expect(crumb.y).toBeGreaterThan(berryHold.y - berrySize / 2)
          expect(crumb.y).toBeLessThan(berryHold.y)
          expect(Math.abs(crumb.x - berryHold.x)).toBeLessThan(berrySize * 0.65)
          expect(crumb.dy).toBeGreaterThan(0)
        }
      },
    )

    it('Bulbasaur coge la baya, la sube y después da tres bocados', () => {
      expect(getEatPhasesForSpecies('bulbasaur')).toEqual([
        'appear',
        'grab',
        'lift',
        'bite1',
        'chew1',
        'bite2',
        'chew2',
        'bite3',
        'retract',
        'sparkle',
      ])
    })

    it('dibuja cada látigo en su capa, pegado al dibujo que rebota, y sin animar cada fotograma desde React', () => {
      const markup = renderToStaticMarkup(
        <BulbasaurVine vine={near} stage="hold" side="near" />,
      )
      expect(markup).toContain('data-layer="bulbasaur-vine-near"')
      // Un solo recorrido por látigo: contorno y cuerpo comparten el mismo `d`.
      const strokes = markup.match(/<path d="[^"]*"[^>]*pathLength="1"/g) ?? []
      expect(strokes).toHaveLength(2)
      // Grosor del dibujo oficial: el 7 % del ancho del bulbo.
      expect(markup).toContain('stroke-width="3.9"')
      expect(
        new Set(strokes.map((s) => s.match(/d="([^"]*)"/)?.[1])).size,
      ).toBe(1)
      expect(markup).toContain('attributeName="d"')
      expect(markup).toContain('begin="indefinite"')
    })

    it('el látigo crece al cogerla y se repliega al terminar, con CSS', () => {
      const growing = renderToStaticMarkup(
        <BulbasaurVine vine={far} stage="grow" side="far" />,
      )
      const retracting = renderToStaticMarkup(
        <BulbasaurVine vine={far} stage="retract" side="far" />,
      )
      expect(growing).toContain('animate-vine-grow')
      expect(retracting).toContain('animate-vine-retract')
      // El capullo solo sale con el látigo entero.
      expect(growing).not.toContain('marker-end')
      expect(
        renderToStaticMarkup(
          <BulbasaurVine vine={far} stage="hold" side="far" />,
        ),
      ).toContain('marker-end')
    })
  })

  it('EggshellBits usa el sprite WebP anime de la especie a tamaño mediano y se oscurece de noche', () => {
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
    expect(dayMarkup).toContain('scale-[1.35]')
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
