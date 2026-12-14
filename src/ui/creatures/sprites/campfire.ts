import {
  compileSpriteToPaths,
  type CompiledSprite,
  type PixelPalette,
} from '../pixelArt.ts'

const PALETTE: PixelPalette = {
  K: '#1f191a', // Contorno oscuro
  G: '#8c96a4', // Piedra clara
  S: '#5b6370', // Piedra oscura
  L: '#8a522c', // Tronco claro (encendido)
  B: '#5c3318', // Tronco sombra
  A: '#645c58', // Tronco apagado / ceniza
  C: '#423c3a', // Tronco carbonizado
  R: '#e83818', // Llama exterior roja
  O: '#f87820', // Llama naranja
  Y: '#ffd028', // Llama núcleo dorado
  W: '#fff8a8', // Llama centro brillante
  E: '#9c2c18', // Brasa tenue apagada
}

// 32x20 fogata apagada: piedras grises + troncos cenicientos con brasa mínima
const UNLIT_GRID: readonly string[] = [
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '.......KKK............KKK.......',
  '......KAAAK..........KAAAK......',
  '.......KAAAK...KK...KACCK.......',
  '........KAAAKKEEEKKAACCK........',
  '......KKKKAAACEECCAACKKKK.......',
  '.....KGGGGKKCCCCCCKKGGGGSK......',
  '....KGGSSSKKKKKKKKKKGGSSSSK.....',
  '....KSSSSSKGGGSKGGGSKSSSSSK.....',
  '.....KKKKKKSSSKKSSSKKKKKKK......',
  '..........KKKKKKKKKK............',
  '................................',
]

// Base de fogata encendida: piedras + troncos iluminados por el fuego
const LIT_BASE_GRID: readonly string[] = [
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '.......KKK............KKK.......',
  '......KLLLK..........KLLLK......',
  '.......KLLLK........KLBBK.......',
  '........KLLLK......KLBBK........',
  '......KKKKLLLBBBBBBLLKKKK.......',
  '.....KGGGGKKLBBBBBBKKGGGGSK.....',
  '....KGGSSSKKKKKKKKKKGGSSSSK.....',
  '....KSSSSSKGGGSKGGGSKSSSSSK.....',
  '.....KKKKKKSSSKKSSSKKKKKKK......',
  '..........KKKKKKKKKK............',
  '................................',
]

// Capa animada: lenguas exteriores rojo-naranja
const FLAME_OUTER_GRID: readonly string[] = [
  '................................',
  '................................',
  '...............R................',
  '..............RRR...............',
  '.............RROOR..............',
  '...........RRROOORRR............',
  '..........RROOOOOOORR...........',
  '.........RROOOOOOOOORR..........',
  '........RROOOOOOOOOOORR.........',
  '........ROOOOOOOOOOOOOR.........',
  '........ROOOOOOOOOOOOOR.........',
  '.........ROOOOOOOOOOOR..........',
  '..........ROOOOOOOOOR...........',
  '...........ROOOOOOOR............',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
]

// Capa animada: núcleo dorado y centro brillante
const FLAME_INNER_GRID: readonly string[] = [
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '...............Y................',
  '..............YYY...............',
  '.............YYYYY..............',
  '............YYWWWYY.............',
  '...........YYWWWWWYY............',
  '...........YYWWWWWYY............',
  '............YYWWWYY.............',
  '.............YYYYY..............',
  '..............YYY...............',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
]

// Capa animada: chispas ascendentes
const EMBERS_GRID: readonly string[] = [
  '...........Y........O...........',
  '..................Y.............',
  '.........O......................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
]

export interface CampfireSprites {
  readonly unlit: CompiledSprite
  readonly litBase: CompiledSprite
  readonly flameOuter: CompiledSprite
  readonly flameInner: CompiledSprite
  readonly embers: CompiledSprite
}

export const CAMPFIRE_SPRITES: CampfireSprites = {
  unlit: compileSpriteToPaths({
    width: 32,
    height: 20,
    palette: PALETTE,
    grid: UNLIT_GRID,
  }),
  litBase: compileSpriteToPaths({
    width: 32,
    height: 20,
    palette: PALETTE,
    grid: LIT_BASE_GRID,
  }),
  flameOuter: compileSpriteToPaths({
    width: 32,
    height: 20,
    palette: PALETTE,
    grid: FLAME_OUTER_GRID,
  }),
  flameInner: compileSpriteToPaths({
    width: 32,
    height: 20,
    palette: PALETTE,
    grid: FLAME_INNER_GRID,
  }),
  embers: compileSpriteToPaths({
    width: 32,
    height: 20,
    palette: PALETTE,
    grid: EMBERS_GRID,
  }),
}
