import type { Mood } from '../../../game/types.ts'
import {
  compileSpriteToPaths,
  patchRows,
  shiftGridDown,
  type CompiledSprite,
  type PixelPalette,
} from '../pixelArt.ts'

const PALETTE: PixelPalette = {
  K: '#182436', // Contorno azul muy oscuro
  B: '#58b8e8', // Piel azul celeste base
  L: '#90d8ff', // Piel brillo
  D: '#3484b8', // Piel sombra
  C: '#f8e4a8', // Plastrón crema
  G: '#c8a868', // Líneas plastrón
  S: '#a85828', // Caparazón castaño
  T: '#783818', // Caparazón sombra
  R: '#f8f8f8', // Borde blanco caparazón / brillo ojo
  E: '#a83830', // Ojo rojo-marrón
  P: '#f48898', // Mejilla / boca feliz
  M: '#7a5230', // Barro medio
  N: '#52341c', // Barro oscuro
  W: '#58c8f8', // Lágrima cian
  F: '#c6d6e6', // Sombra suelo suave
}

// 32x32 Squirtle bebé chibi GBA mirando a la izquierda con caparazón y cola en espiral
const SQUIRTLE_NORMAL_GRID: readonly string[] = [
  '................................',
  '................................',
  '................................',
  '................................',
  '.......KKKKKK...................',
  '.....KKLLLLLLKK.................',
  '....KLLBBBBBBBBK................',
  '...KLBBBBBBBBBBBK...............',
  '...KBBBBBBBBBBBBK...............',
  '..KBBREBBBBBREBBK...............',
  '..KBREEBBBBBREBBK...............',
  '..KBBEEBBBBBBEEBK...............',
  '..KBBBBBBBBBBBBBK...............',
  '...KBBBKKKKKBBBK..KKKK..........',
  '....KKBBBBBBBKKK.KRSSSK.........',
  '...KBBCCCCCCCRSSKKRSSSSK..KKKK..',
  '..KBBCCCCCCCCRSSSKRSSSTKKLLLLBK.',
  '..KKKCCGCCCCCRSSSKRSSSTKLBBBBDBK',
  '....KCCCCCCCCRSSSKRSSSTKLBBKBDKK',
  '....KCCGGGGGGRSSSKRSSSTKLBBDDDK.',
  '.....KCCCCCCCRSSSKRSTTTKBBBDDK..',
  '.....KBCCCCCCRSSSKRTTTTKBBDDK...',
  '......KBBBBBBKKKKKKTTTTBBDDK....',
  '......KDDDDDBBBBBBBBBDDDDDK.....',
  '.....KDDK...KDDK................',
  '.....KBBK...KBBK................',
  '.....KKK....KKK.................',
  '....FFFFFFFFFFFFFFFF............',
  '................................',
  '................................',
  '................................',
  '................................',
]

// Contento: ojos ^ ^, sonrisa abierta, mejillas rosas y bracitos levantados
const HAPPY_GRID = patchRows(SQUIRTLE_NORMAL_GRID, {
  9: '..KBBBBBBBBBBBBBK...............',
  10: '..KBBKKBBBBBBKKBK...............',
  11: '..KBPBBBBBBBBBBPK...............',
  12: '..KBBBBKKKKKBBBBK...............',
  13: '...KBBKEPPPKBBBK..KKKK..........',
  14: '.KK.KKBKKKKKBKKK.KRSSSK.........',
  15: 'KLLKBBCCCCCCCRSSKKRSSSSK..KKKK..',
  16: '.KKBBCCCCCCCCRSSSKRSSSTKKLLLLBK.',
})

// Triste: ojos tristes con lágrimas cian visibles y boca hacia abajo
const SAD_GRID = patchRows(SQUIRTLE_NORMAL_GRID, {
  9: '..KBBBBBBBBBBBBBK...............',
  10: '..KBBREBBBBBREBBK...............',
  11: '..KBBEEBBBBBBEEBK...............',
  12: '..KBBWWBBBBBBWWBK...............',
  13: '...KBWWKKKKKBWWK..KKKK..........',
  14: '....KKBKBBKBKKKK.KRSSSK.........',
})

// Sucio: ojos entrecerrados incómodos y manchas de barro en frente, pecho y caparazón
const DIRTY_GRID = patchRows(SQUIRTLE_NORMAL_GRID, {
  7: '...KLBBMMBBBBBBBK...............',
  8: '...KBBBNNBBBBBBBK...............',
  10: '..KBBKKBBBBBBKKBK...............',
  11: '..KBBBBBBBBBBBBBK...............',
  16: '..KBBCCMMCCCCRSSSKRSSSTKKLLLLBK.',
  17: '..KKKCCNNCCCCRSSSKRSSSTKLBBBBDBK',
  19: '....KCCGGGGGGRSSSKRMNNTKLBBDDDK.',
})

// Dormido: postura 1 px más baja, ojos cerrados horizontales en línea limpia
const SLEEPING_BASE = patchRows(SQUIRTLE_NORMAL_GRID, {
  9: '..KBBBBBBBBBBBBBK...............',
  10: '..KBBBBBBBBBBBBBK...............',
  11: '..KBBKKBBBBBBKKBK...............',
  12: '..KBBBBBBBBBBBBBK...............',
  13: '...KBBBBKKKBBBBK..KKKK..........',
})

const SLEEPING_GRID = patchRows(shiftGridDown(SLEEPING_BASE, 1), {
  27: '....FFFFFFFFFFFFFFFF............',
})

export const SQUIRTLE_BABY_SPRITES: Readonly<Record<Mood, CompiledSprite>> = {
  normal: compileSpriteToPaths({
    width: 32,
    height: 32,
    palette: PALETTE,
    grid: SQUIRTLE_NORMAL_GRID,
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
