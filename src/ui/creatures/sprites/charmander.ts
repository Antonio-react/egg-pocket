import type { Mood } from '../../../game/types.ts'
import {
  compileSpriteToPaths,
  patchRows,
  shiftGridDown,
  type CompiledSprite,
  type PixelPalette,
} from '../pixelArt.ts'

const PALETTE: PixelPalette = {
  K: '#261816', // Contorno oscuro cálido
  O: '#f87828', // Piel naranja base
  H: '#ffa848', // Piel brillo
  D: '#c84818', // Piel sombra
  C: '#ffe490', // Barriga crema
  B: '#e8c468', // Barriga sombra
  E: '#206878', // Ojo verde-azulado oscuro
  W: '#ffffff', // Brillo ojo
  R: '#f04020', // Llama exterior roja / boca
  Y: '#ffd028', // Llama media dorada
  Z: '#fff8a0', // Núcleo blanco-amarillo llama
  P: '#ff9098', // Mejilla / lengua
  M: '#7a5230', // Barro / hollín medio
  N: '#52341c', // Barro / hollín oscuro
  T: '#58c8f8', // Lágrima cian
  F: '#d8cfc6', // Sombra suelo suave
}

// 32x32 Charmander bebé chibi GBA, lagarto bípedo mirando a la izquierda con llama en la cola a la derecha
const CHARMANDER_NORMAL_GRID: readonly string[] = [
  '................................',
  '................................',
  '................................',
  '................................',
  '.......KKKKK....................',
  '......KHHHHHK...................',
  '.....KHHHOOOHK..................',
  '....KHOOOOOOOHK...........KK....',
  '....KHOOOOOOOOK..........KRRK...',
  '...KHOEOOOOOOOK.........KRYYRK..',
  '...KOWEKOOOOEOK.........KRZYRK..',
  '...KOEEKOOOWEEK.........KRYZRK..',
  '...KOOOOOOOEEDK..........KRRK...',
  '....KOOOKKKOOK............KK....',
  '.....KKOOOOOK............KDDK...',
  '....KHOCCCCOOK..........KOODK...',
  '...KHOCCCCCCOK.........KOOODK...',
  '...KKOCCCCCCOKK........KOODK....',
  '....KKOCCCCBOKK.......KOODK.....',
  '.....KOOCCCBBOK......KOODK......',
  '.....KOOOCCBBOKKKKKKKOODK.......',
  '......KOOOCBBBOOOOOOOODK........',
  '......KDOOOBBBOOOOOODDK.........',
  '.......KDOOOOOOODDDDDK..........',
  '......KDDK...KDDK...............',
  '......KDDK...KDDK...............',
  '......WKKW...WKKW...............',
  '.....FFFFFFFFFFFFFF.............',
  '................................',
  '................................',
  '................................',
  '................................',
]

// Llama más grande y brillante + ojos ^ ^ + sonrisa abierta + bracitos alzados
const HAPPY_GRID = patchRows(CHARMANDER_NORMAL_GRID, {
  6: '.....KHHHOOOHK............KK....',
  7: '....KHOOOOOOOHK..........KRRK...',
  8: '....KHOOOOOOOOK.........KRYZRK..',
  9: '...KHOOOOOOOOOK........KRYYZZRK.',
  10: '...KOKKOOOKKKOK........KRYZZYRK.',
  11: '...KOOPOOOOOPOK........KRYYRYRK.',
  12: '...KOOOKKKOOOOK.........KRYYRK..',
  13: '....KOORRRKOOK...........KRRK...',
  14: '..KK.KKOPPKOK.............KK....',
  15: '.KHHKHOCCCCOOK..KK.......KDDK...',
  16: '..KKKHOCCCCCCOKKHHK.....KOODK...',
  17: '....KKOCCCCCCOKKK......KOOODK...',
})

// Llama pequeña + lágrima + boca triste invertida + brazos caídos
const SAD_GRID = patchRows(CHARMANDER_NORMAL_GRID, {
  7: '....KHOOOOOOOHK.................',
  8: '....KHOOOOOOOOK.................',
  9: '...KHOOOOOOOOOK...........KK....',
  10: '...KOWEKOOOWEEK..........KRRK...',
  11: '...KOTEEOOOTEEK..........KRYRK..',
  12: '...KOTTKKKOTTDK...........KKK...',
  13: '....KOKOOOKKOK............KDDK..',
  14: '.....KKOOOOOK............KOODK..',
  15: '....KHOCCCCOOK..........KOOODK..',
})

// Manchas de hollín/barro y ojos entrecerrados
const DIRTY_GRID = patchRows(CHARMANDER_NORMAL_GRID, {
  6: '.....KHHHOOOHK..................',
  7: '....KHOOMMOOOHK...........KK....',
  9: '...KHOOOOOOOOOK.........KRYYRK..',
  10: '...KOKKOOOOOKOK.........KRZYRK..',
  11: '...KOEEKOOOKKEK.........KRYZRK..',
  12: '...KOOOOOMMOODK..........KRRK...',
  13: '....KOOOKKKOOK............KK....',
  16: '...KHOCCMMCCOK.........KOOODK...',
  17: '...KKOCCNNCCOKK........KOODK....',
  21: '......KOOOCBBBOONMOOODK.........',
})

// Dormido: postura 1 px más baja, ojos cerrados en línea suave y llama tranquila
const SLEEPING_BASE = patchRows(CHARMANDER_NORMAL_GRID, {
  7: '....KHOOOOOOOHK.................',
  8: '....KHOOOOOOOOK.................',
  9: '...KHOOOOOOOOOK...........KK....',
  10: '...KOOOOOOOOOOK..........KRRK...',
  11: '...KOKKOOOOKKOK..........KRYRK..',
  12: '...KOOOOOOOOODK...........KKK...',
  13: '....KOOOKKOOOK............KDDK..',
  14: '.....KKOOOOOK............KOODK..',
  15: '....KHOCCCCOOK..........KOOODK..',
})

const SLEEPING_GRID = patchRows(shiftGridDown(SLEEPING_BASE, 1), {
  27: '.....FFFFFFFFFFFFFF.............',
})

export const CHARMANDER_BABY_SPRITES: Readonly<Record<Mood, CompiledSprite>> = {
  normal: compileSpriteToPaths({
    width: 32,
    height: 32,
    palette: PALETTE,
    grid: CHARMANDER_NORMAL_GRID,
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
