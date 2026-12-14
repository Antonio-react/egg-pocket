import type { SpeciesId } from '../../../game/types.ts'
import {
  compileSpriteToPaths,
  type CompiledSprite,
  type PixelPalette,
} from '../pixelArt.ts'

const BULBASAUR_EGG_PALETTE: PixelPalette = {
  K: '#1b2632', // Contorno oscuro
  M: '#74cca8', // Cáscara verde menta base
  L: '#a4ead0', // Brillo especular
  D: '#4aa080', // Sombra cáscara
  S: '#266c54', // Manchas verde oscuro
  V: '#1c4e3c', // Sombra manchas / corona
  G: '#58b848', // Brote verde arriba
  H: '#88e068', // Brillo brote
  F: '#c6d8ce', // Sombra suelo
}

// Huevo de Bulbasaur: cáscara menta con manchas orgánicas oscuras y pequeño brote en la corona
const BULBASAUR_EGG_GRID: readonly string[] = [
  '................................',
  '................................',
  '.............KKKK...............',
  '............KHHGGK..............',
  '...........KGGVVGGK.............',
  '..........KKLLMMMMKK............',
  '.........KLLMMMMMMMMK...........',
  '........KLLMMMMMMMMDDK..........',
  '.......KLLMMMMSMMMMMDDK.........',
  '......KLLMMMMSSSMMMMMDDK........',
  '......KLMMSMMSSSMMMMMDDK........',
  '.....KLMMSSSMMMMVMMMMMDDK.......',
  '.....KLMMSSVMMMMMMMMSMDDK.......',
  '.....KLMMSVMMMMMMSMMSSDDK.......',
  '.....KLMMMMMMMMMSSSMSSDDK.......',
  '.....KLMMMMMMMMMSSSVSSDDK.......',
  '.....KMMSSMMMMMMMVVMMDDDK.......',
  '.....KMSSSVMMMMMMMMDDDDDK.......',
  '......KMSSVMMMMMMSDDDDDK........',
  '......KMMVMMMMMMSSDDDDDK........',
  '.......KMMMMMMMMSVDDDDK.........',
  '........KDDDDDDDDDDDDK..........',
  '.........KDDDDDDDDDDK...........',
  '..........KKKKKKKKKK............',
  '........FFFFFFFFFFFFFF..........',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
]

const CHARMANDER_EGG_PALETTE: PixelPalette = {
  K: '#261816', // Contorno cálido
  O: '#f88028', // Cáscara naranja base
  H: '#ffb058', // Brillo especular
  D: '#c84c18', // Sombra cáscara
  C: '#ffe694', // Banda crema inferior
  B: '#e8c468', // Sombra crema
  R: '#e83818', // Lenguas de fuego rojas
  Y: '#ffd028', // Detalle dorado fuego
  F: '#d8cfc6', // Sombra suelo
}

// Huevo de Charmander: naranja con base crema y lenguas de fuego ascendiendo
const CHARMANDER_EGG_GRID: readonly string[] = [
  '................................',
  '................................',
  '.............KKKK...............',
  '............KHHHOK..............',
  '...........KHHHOOOK.............',
  '..........KHHHOOOOOK............',
  '.........KHHHOOOOOODK...........',
  '........KHHHOOOOOOODDK..........',
  '.......KHHROOOOOORRODDK.........',
  '......KHHRROOOOOORRYODDK........',
  '......KHORROOOORRRYYODDK........',
  '.....KHOORRYOORRYYYYRODDK.......',
  '.....KHOORRYRRRRYYYYRODDK.......',
  '.....KHORRYYYYRRYYYYYODDK.......',
  '.....KHORRYYYYCCYYYYRODDK.......',
  '.....KHORRYCCCCCCCCRYODDK.......',
  '.....KHORRCCCCCCCCCCRODDK.......',
  '.....KHORCCCCCCCCCCCCBBKK.......',
  '......KHCCCCCCCCCCCCBBBK........',
  '......KCCCCCCCCCCCCBBBBK........',
  '.......KCCCCCCCCCCBBBBK.........',
  '........KBBBBBBBBBBBBK..........',
  '.........KBBBBBBBBBBK...........',
  '..........KKKKKKKKKK............',
  '........FFFFFFFFFFFFFF..........',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
]

const SQUIRTLE_EGG_PALETTE: PixelPalette = {
  K: '#182436', // Contorno azul oscuro
  B: '#60bcf0', // Cáscara azul celeste base
  L: '#98dcff', // Brillo especular
  D: '#3888c0', // Sombra cáscara
  S: '#a85c2c', // Placas caparazón
  T: '#7c3c18', // Sombra placas
  W: '#f8f8f0', // Borde blanco caparazón / ola
  F: '#c6d6e6', // Sombra suelo
}

// Huevo de Squirtle: azul celeste con placas hexagonales de caparazón marrón bordeadas en blanco y ola
const SQUIRTLE_EGG_GRID: readonly string[] = [
  '................................',
  '................................',
  '.............KKKK...............',
  '............KLLBBK..............',
  '...........KLLBBBBK.............',
  '..........KLLBBBBBBK............',
  '.........KLLBBBBBBBDK...........',
  '........KLLBBBBBBBDDDK..........',
  '.......KLLBBBWWWWBBDDDK.........',
  '......KLLBBBWSSSSWBBDDDK........',
  '......KLBBBWSSSSSSWBBDDK........',
  '.....KLBBBBWSSSTTSWBBBDDK.......',
  '.....KLBBBBBWSSSSWBBBBDDK.......',
  '.....KLBWWBBWWWWWWBBWWDDK.......',
  '.....KLWSSWBBBBBBBBWSSWDK.......',
  '.....KLWSSSWBBBBBBWSSTWDK.......',
  '.....KBWSTTWBWWWWBWSSTWDK.......',
  '.....KBWWWWWWLLLLWWWWWWBK.......',
  '......KBBBBBLLBBLLBBDDDK........',
  '......KBBBBBBBBBBBBDDDDK........',
  '.......KBBBBBBBBBBDDDDK.........',
  '........KDDDDDDDDDDDDK..........',
  '.........KDDDDDDDDDDK...........',
  '..........KKKKKKKKKK............',
  '........FFFFFFFFFFFFFF..........',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
]

export const EGG_SPRITES: Readonly<Record<SpeciesId, CompiledSprite>> = {
  bulbasaur: compileSpriteToPaths({
    width: 32,
    height: 32,
    palette: BULBASAUR_EGG_PALETTE,
    grid: BULBASAUR_EGG_GRID,
  }),
  charmander: compileSpriteToPaths({
    width: 32,
    height: 32,
    palette: CHARMANDER_EGG_PALETTE,
    grid: CHARMANDER_EGG_GRID,
  }),
  squirtle: compileSpriteToPaths({
    width: 32,
    height: 32,
    palette: SQUIRTLE_EGG_PALETTE,
    grid: SQUIRTLE_EGG_GRID,
  }),
}

/** Devuelve el sprite pixel art compilado del huevo de una especie. */
export function getEggSprite(species: SpeciesId): CompiledSprite {
  return EGG_SPRITES[species]
}
