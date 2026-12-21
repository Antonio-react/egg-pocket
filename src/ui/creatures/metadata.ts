import { getCreaturePose } from '../../game/needs.ts'
import type { CreaturePose, Mood, SpeciesId, Stage } from '../../game/types.ts'

export const POSE_ANIMATION_CLASS: Readonly<Record<CreaturePose, string>> = {
  happy: 'animate-creature-bounce',
  normal: 'animate-creature-breathe',
  sad: 'animate-creature-droop',
  hungry: 'animate-creature-droop',
  dirty: 'animate-creature-shiver',
  'sad-dirty': 'animate-creature-droop',
  'hungry-dirty': 'animate-creature-droop',
  sleeping: 'animate-creature-sleep',
  'sleeping-dirty': 'animate-creature-sleep',
  peeking: 'animate-creature-breathe',
  'peeking-dirty': 'animate-creature-breathe',
}

export const POSE_LABEL_ES: Readonly<Record<CreaturePose, string>> = {
  happy: 'contento',
  normal: 'tranquilo',
  sad: 'triste',
  hungry: 'hambriento',
  dirty: 'sucio',
  'sad-dirty': 'triste y sucio',
  'hungry-dirty': 'hambriento y sucio',
  sleeping: 'dormido',
  'sleeping-dirty': 'dormido y sucio',
  peeking: 'dormido con un ojo abierto',
  'peeking-dirty': 'dormido con un ojo abierto y sucio',
}

/** Construye la etiqueta accesible en español para el ánimo compuesto de la criatura. */
export function getMoodLabelEs(mood: Mood): string {
  return POSE_LABEL_ES[getCreaturePose(mood)]
}

interface FlameCut {
  /** Contorno de la llama, en % del sprite. El vértice interior es la punta de la cola. */
  readonly outline: readonly string[]
  /** Punta de la cola: el punto fijo desde el que sube y baja la llama. */
  readonly tip: { readonly x: number; readonly y: number }
  /** Giro desde la vertical hacia donde apunta la llama. */
  readonly tilt: number
}

const HAPPY_FLAME: FlameCut = {
  outline: [
    '72.9% 26.4%',
    '92.7% 26.4%',
    '92.7% 60.6%',
    '83.6% 60.6%',
    '82.1% 57.6%',
    '80.8% 60.6%',
    '72.9% 60.6%',
  ],
  tip: { x: 82.1, y: 57.6 },
  tilt: 0,
}
const NORMAL_FLAME: FlameCut = {
  outline: [
    '73.9% 29.4%',
    '91.7% 29.4%',
    '91.7% 60.9%',
    '83.8% 60.9%',
    '82.4% 59.1%',
    '81.2% 60.9%',
    '73.9% 60.9%',
  ],
  tip: { x: 82.4, y: 59.1 },
  tilt: 0,
}
const SAD_FLAME: FlameCut = {
  outline: [
    '75.6% 36.2%',
    '90.2% 36.2%',
    '90.2% 60.8%',
    '83.5% 60.8%',
    '82.3% 58.2%',
    '81.1% 60.8%',
    '75.6% 60.8%',
  ],
  tip: { x: 82.3, y: 58.2 },
  tilt: 0,
}
/** Dormido, la cola está en el suelo y la llama apunta a la izquierda. */
const CURLED_FLAME: FlameCut = {
  outline: [
    '32.6% 81.4%',
    '42% 78.8%',
    '55.2% 78.8%',
    '55.2% 80.2%',
    '57% 80.2%',
    '57% 87%',
    '52% 88.3%',
    '57% 91.2%',
    '57% 95.2%',
    '32.6% 95.2%',
  ],
  tip: { x: 52, y: 88.3 },
  tilt: -70,
}

/**
 * Llama de la cola de Charmander en cada pose (en % del sprite): cómo se recorta, desde dónde
 * se mueve y el centro de la luz que da de noche sobre la piel.
 */
export const CHARMANDER_FLAME: Readonly<
  Record<
    CreaturePose,
    FlameCut & { readonly light: { readonly x: number; readonly y: number } }
  >
> = {
  happy: { ...HAPPY_FLAME, light: { x: 82.6, y: 44.7 } },
  normal: { ...NORMAL_FLAME, light: { x: 82.7, y: 46.1 } },
  sad: { ...SAD_FLAME, light: { x: 82.7, y: 49.5 } },
  hungry: { ...SAD_FLAME, light: { x: 82.7, y: 49.5 } },
  dirty: { ...NORMAL_FLAME, light: { x: 82.7, y: 46.2 } },
  'sad-dirty': { ...SAD_FLAME, light: { x: 82.9, y: 49.1 } },
  'hungry-dirty': { ...SAD_FLAME, light: { x: 82.9, y: 49.1 } },
  sleeping: { ...CURLED_FLAME, light: { x: 46.1, y: 85.5 } },
  'sleeping-dirty': { ...CURLED_FLAME, light: { x: 43.6, y: 85.5 } },
  peeking: { ...CURLED_FLAME, light: { x: 43.1, y: 85.5 } },
  'peeking-dirty': { ...CURLED_FLAME, light: { x: 43.5, y: 85.5 } },
}

/**
 * Zona aproximada de la cabeza de cada especie (en % de la caja de la criatura),
 * usada para guiar la luz y detectar las caricias de «Mimar».
 */
export const PET_HEAD_ZONE: Readonly<
  Record<
    SpeciesId,
    {
      readonly x: number
      readonly y: number
      readonly width: number
      readonly height: number
    }
  >
> = {
  bulbasaur: { x: 10, y: 24, width: 52, height: 34 },
  charmander: { x: 19, y: 4, width: 40, height: 32 },
  squirtle: { x: 19, y: 10, width: 42, height: 30 },
}

interface BubbleCorner {
  readonly right: number
  readonly bottom: number
}

/**
 * Dónde va la esquina inferior derecha del bocadillo de la manzana, en % del dibujo contando
 * desde la derecha y desde abajo. Dormida, la cabeza está más baja.
 */
export const HUNGRY_BUBBLE_POSITION: Readonly<
  Record<
    SpeciesId,
    { readonly awake: BubbleCorner; readonly curled: BubbleCorner }
  >
> = {
  bulbasaur: {
    awake: { right: 93.1, bottom: 70 },
    curled: { right: 91.6, bottom: 65.3 },
  },
  charmander: {
    awake: { right: 80.6, bottom: 82.5 },
    curled: { right: 83, bottom: 69.2 },
  },
  squirtle: {
    awake: { right: 79.1, bottom: 76.2 },
    curled: { right: 81.4, bottom: 56 },
  },
}

/**
 * Resuelve la fase visual disponible para una criatura.
 * En la Fase 1 solo existe el arte de la fase 1 (bebé); en la tarea 2.9 se añadirán las fases 2 y 3.
 */
export function resolveAvailableStage(_stage: Stage): Stage {
  return 1
}
