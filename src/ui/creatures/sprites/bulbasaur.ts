import type { Mood } from '../../../game/types.ts'
import {
  compileSpriteToPaths,
  patchRows,
  shiftGridDown,
  type CompiledSprite,
  type PixelPalette,
} from '../pixelArt.ts'

const PALETTE: PixelPalette = {
  K: '#1b2632', // Contorno oscuro tintado
  B: '#68c8a8', // Piel verde azulada base
  L: '#98e4c8', // Piel brillo
  D: '#409880', // Piel sombra
  S: '#266858', // Manchas verde oscuro
  G: '#48a848', // Bulbo base
  H: '#78d058', // Bulbo brillo
  V: '#2a7030', // Bulbo sombra
  R: '#d83848', // Ojo rojo / lengua
  W: '#ffffff', // Brillo ojo
  P: '#f48898', // Mejillas / interior boca
  M: '#7a5230', // Barro medio
  N: '#58381e', // Barro oscuro
  C: '#58c8f8', // Lágrima azul cian
  F: '#c6d8ce', // Sombra suelo suave
}

// 32x32 Bulbasaur bebé chibi GBA mirando ligeramente a la izquierda
const BULBASAUR_NORMAL_GRID: readonly string[] = [
  '................................',
  '................................',
  '................................',
  '.................KK.............',
  '................KHHK............',
  '...............KHGGVK...........',
  '.......KK.....KHHGGVK...........',
  '......KLLK...KHGGGGVVK..........',
  '.....KLBBK..KKHGGGGVVK..........',
  '.....KBBBBKHHGGGGGGGVK..........',
  '....KLLLLBKKGGGGGGGVVK..........',
  '...KLBBBBBBKGGGGGGGVVK..........',
  '...KBBBBBBBKGGGGGGGVKK..........',
  '..KLLBBKBBBBKGGGGGVVBBK.........',
  '..KLWKRKBBBBKVVVVVBBBBK.........',
  '..KLLRRKBBWKBBBBBBBBSSK.........',
  '..KBBBBKBBWRKBBBBBBBSSBK........',
  '..KBBBBBBBRRKBBBSSBBBSBK........',
  '...KBBKKKKBBBBBBSSBBBDBK........',
  '...KDBBBBBBBBBBBSSBBDDK.........',
  '....KDDDDDDDDDDDDDDDDK..........',
  '.....KBBBKK..KBBKK.KBBK.........',
  '.....KBBK....KBBK..KDBK.........',
  '.....KDBK....KDBK..KDBK.........',
  '.....KKK.....KKK...KKK..........',
  '....FFFFFFFFFFFFFFFFFFF.........',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
]

// Contento: arcos ^ ^ limpios, mejillas rosas y boca abierta con lengüita
const HAPPY_GRID = patchRows(BULBASAUR_NORMAL_GRID, {
  14: '..KLLKKKBBBBKVVVVVBBBBK.........',
  15: '..KLKBBKBBKKBBBBBBBBSSK.........',
  16: '..KBBBBBBKBBKBBBBBBBSSBK........',
  17: '..KBPBBBBBBBBBPPSSBBBSBK........',
  18: '...KBBKKKKBBBBBBSSBBBDBK........',
  19: '...KDBKPPKBBBBBBSSBBDDK.........',
  20: '....KDDKKDDDDDDDDDDDDK..........',
})

// Triste: cejas inclinadas, ojos llorosos con lágrima cian cayendo y boca triste
const SAD_GRID = patchRows(BULBASAUR_NORMAL_GRID, {
  13: '..KLLBBBBBBBKGGGGGVVBBK.........',
  14: '..KLLKBBKBBBKVVVVVBBBBK.........',
  15: '..KLWKRRKBWKBBBBBBBBSSK.........',
  16: '..KLLCCKBBWRKBBBBBBBSSBK........',
  17: '..KBBCCBBBRRKBBBSSBBBSBK........',
  18: '...KBBBBBBBBBBBBSSBBBDBK........',
  19: '...KDBKKKKBBBBBBSSBBDDK.........',
})

// Sucio: ojos entrecerrados incómodos + manchas claras de barro en frente, lomo y bulbo
const DIRTY_GRID = patchRows(BULBASAUR_NORMAL_GRID, {
  9: '.....KBBBBKHHGGMMGGGVK..........',
  10: '....KLLLLBKKGGGNNMGVVK..........',
  14: '..KLKKBKBBBBKVVVVVBBBBK.........',
  15: '..KLLBBKKKBBKBBBBBBBSSK.........',
  16: '..KBBBBBBBKKKBBBMMBBSSBK........',
  17: '..KBBMMBBBBBBBBBNNBBBSBK........',
  18: '...KBBKKKKBBBBBBSSBBBDBK........',
  19: '...KDBBBBMNBBBBBSSBBDDK.........',
  20: '....KDDDDMNDDDDDDDDDDK..........',
})

// Dormido: ojos cerrados horizontales limpios (- -), boquita relajada y 1 px más bajo
const SLEEPING_BASE = patchRows(BULBASAUR_NORMAL_GRID, {
  13: '..KLLBBBBBBBKGGGGGVVBBK.........',
  14: '..KLLBBBBBBBKVVVVVBBBBK.........',
  15: '..KLLKKKBBBBBBBBBBBBSSK.........',
  16: '..KBBBBBBBKKKBBBBBBBSSBK........',
  17: '..KBBBBBBBBBBBBBSSBBBSBK........',
  18: '...KBBBKKBBBBBBBSSBBBDBK........',
  19: '...KDBBBBBBBBBBBSSBBDDK.........',
})

const SLEEPING_GRID = patchRows(shiftGridDown(SLEEPING_BASE, 1), {
  26: '....FFFFFFFFFFFFFFFFFFF.........',
})

export const BULBASAUR_BABY_SPRITES: Readonly<Record<Mood, CompiledSprite>> = {
  normal: compileSpriteToPaths({
    width: 32,
    height: 32,
    palette: PALETTE,
    grid: BULBASAUR_NORMAL_GRID,
  }),
  happy: compileSpriteToPaths({
    width: 32,
    height: 32,
    palette: PALETTE,
    grid: HAPPY_GRID,
  }),
  sad: compileSpriteToPaths({
    width: 32,
    height: 32,
    palette: PALETTE,
    grid: SAD_GRID,
  }),
  dirty: compileSpriteToPaths({
    width: 32,
    height: 32,
    palette: PALETTE,
    grid: DIRTY_GRID,
  }),
  sleeping: compileSpriteToPaths({
    width: 32,
    height: 32,
    palette: PALETTE,
    grid: SLEEPING_GRID,
  }),
}
