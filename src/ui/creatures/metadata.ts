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

export interface FlameCut {
  /** Contorno de la llama, en % del sprite. El vértice interior es la punta de la cola. */
  readonly outline: readonly string[]
  /** Punta de la cola: el punto fijo desde el que sube y baja la llama. */
  readonly tip: { readonly x: number; readonly y: number }
  /** Giro desde la vertical hacia donde apunta la llama. */
  readonly tilt: number
}

export interface CharmanderFlameSpec extends FlameCut {
  readonly light: { readonly x: number; readonly y: number }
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
  Record<CreaturePose, CharmanderFlameSpec>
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

export type CharmanderEatPoseKey =
  | 'bite'
  | 'chew'
  | 'bite2'
  | 'chew2'
  | 'biteDirty'
  | 'chewDirty'
  | 'bite2Dirty'
  | 'chew2Dirty'
  | 'happyDirty'

const NORMAL_EAT_FLAME: CharmanderFlameSpec = {
  ...NORMAL_FLAME,
  light: { x: 82.7, y: 46 },
}

const CHEW2_EAT_FLAME: CharmanderFlameSpec = {
  outline: [
    '72.6% 28.4%',
    '91.2% 28.4%',
    '91.2% 60.8%',
    '82.8% 60.8%',
    '81.3% 58.6%',
    '79.8% 60.8%',
    '72.6% 60.8%',
  ],
  tip: { x: 81.3, y: 58.6 },
  tilt: 0,
  light: { x: 81.8, y: 44.9 },
}

const HAPPY_EAT_FLAME: CharmanderFlameSpec = {
  ...HAPPY_FLAME,
  light: { x: 82.6, y: 44.4 },
}

/** Recortes de la llama de la cola de Charmander durante las poses de «Comer». */
export const CHARMANDER_EAT_FLAME: Readonly<
  Record<CharmanderEatPoseKey, CharmanderFlameSpec>
> = {
  bite: NORMAL_EAT_FLAME,
  chew: NORMAL_EAT_FLAME,
  bite2: NORMAL_EAT_FLAME,
  chew2: CHEW2_EAT_FLAME,
  biteDirty: NORMAL_EAT_FLAME,
  chewDirty: NORMAL_EAT_FLAME,
  bite2Dirty: NORMAL_EAT_FLAME,
  chew2Dirty: CHEW2_EAT_FLAME,
  happyDirty: HAPPY_EAT_FLAME,
}

export interface PetHeadZone {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

/**
 * Zona aproximada de la cabeza de cada especie (en % de la caja de la criatura),
 * usada para guiar la luz y detectar las caricias de «Mimar».
 */
export const PET_HEAD_ZONE: Readonly<Record<SpeciesId, PetHeadZone>> = {
  bulbasaur: { x: 10, y: 24, width: 52, height: 34 },
  charmander: { x: 19, y: 4, width: 40, height: 32 },
  squirtle: { x: 19, y: 10, width: 42, height: 30 },
}

export const PET_HEAD_ZONE_BY_STAGE: Partial<
  Record<SpeciesId, Partial<Record<Stage, PetHeadZone>>>
> = {
  bulbasaur: {
    2: { x: 6, y: 31, width: 44, height: 33 },
  },
}

export function getPetHeadZone(species: SpeciesId, stage: Stage): PetHeadZone {
  return PET_HEAD_ZONE_BY_STAGE[species]?.[stage] ?? PET_HEAD_ZONE[species]
}

interface BubbleCorner {
  readonly right: number
  readonly bottom: number
}

export interface HungryBubbleCorners {
  readonly awake: BubbleCorner
  readonly curled: BubbleCorner
}

/**
 * Dónde va la esquina inferior derecha del bocadillo de la manzana, en % del dibujo contando
 * desde la derecha y desde abajo. Dormida, la cabeza está más baja.
 */
export const HUNGRY_BUBBLE_POSITION: Readonly<
  Record<SpeciesId, HungryBubbleCorners>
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

export const HUNGRY_BUBBLE_POSITION_BY_STAGE: Partial<
  Record<SpeciesId, Partial<Record<Stage, HungryBubbleCorners>>>
> = {
  bulbasaur: {
    2: {
      awake: { right: 89, bottom: 68 },
      curled: { right: 91, bottom: 56 },
    },
  },
}

export function getHungryBubblePosition(
  species: SpeciesId,
  stage: Stage,
): HungryBubbleCorners {
  return (
    HUNGRY_BUBBLE_POSITION_BY_STAGE[species]?.[stage] ??
    HUNGRY_BUBBLE_POSITION[species]
  )
}

export const SLEEPING_ZZZ_ORIGIN: Readonly<Record<SpeciesId, BoxPoint>> = {
  bulbasaur: { x: 16, y: 31 },
  charmander: { x: 48, y: 39 },
  squirtle: { x: 48, y: 50 },
}

export const SLEEPING_ZZZ_ORIGIN_BY_STAGE: Partial<
  Record<SpeciesId, Partial<Record<Stage, BoxPoint>>>
> = {
  bulbasaur: {
    2: { x: 20, y: 27 },
  },
}

export function getSleepingZzzOrigin(
  species: SpeciesId,
  stage: Stage,
): BoxPoint {
  return (
    SLEEPING_ZZZ_ORIGIN_BY_STAGE[species]?.[stage] ??
    SLEEPING_ZZZ_ORIGIN[species]
  )
}

/** Textos de las interacciones de Limpiar, Mimar y Comer. */
export const CLEAN_MESSAGE_SCRUB = 'Frota con el dedo hasta que quede limpio.'
export const CLEAN_MESSAGE_DONE = '¡Ha quedado reluciente!'
export const PET_MESSAGE_GUIDE = 'Acaríciale la cabeza con el dedo.'
export const EAT_MESSAGE_DONE = '¡Qué rica!'

/** Frase final de «Mimar» con el nombre de la criatura. */
export function getPetDoneMessage(name: string): string {
  return `¡Qué feliz está ${name}!`
}

/** Nombre visible de la baya que come cada especie. */
export const BERRY_NAME_ES: Readonly<Record<SpeciesId, string>> = {
  bulbasaur: 'Meloc',
  charmander: 'Caoca',
  squirtle: 'Aranja',
}

/** Colores de las chispas y destellos finales de «Comer» según el tipo elemental. */
export const TYPE_SPARK_COLORS: Readonly<
  Record<SpeciesId, readonly [string, string, string]>
> = {
  bulbasaur: ['#4ade80', '#86efac', '#fef08a'],
  charmander: ['#fb923c', '#fde047', '#f87171'],
  squirtle: ['#38bdf8', '#7dd3fc', '#e0f2fe'],
}

/** Frase inicial al dar de comer (cabe en dos líneas de 24 px en 320 px). */
export function getEatStartMessage(name: string, species: SpeciesId): string {
  return `¡${name} come una baya ${BERRY_NAME_ES[species]}!`
}

/** Fases de la secuencia de «Comer» por especie (mínimo dos bocados hasta terminarla). */
export type EatPhase =
  | 'appear'
  | 'grab'
  | 'lift'
  | 'bite1'
  | 'chew1'
  | 'bite2'
  | 'chew2'
  | 'bite3'
  | 'retract'
  | 'sparkle'

export function getEatPhasesForSpecies(
  species: SpeciesId,
): readonly EatPhase[] {
  if (species === 'bulbasaur') {
    return [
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
    ]
  }
  return ['appear', 'bite1', 'chew1', 'bite2', 'chew2', 'sparkle']
}

/** Un punto en coordenadas 0..100 del recuadro de la criatura. */
export interface BoxPoint {
  readonly x: number
  readonly y: number
}

/**
 * Las posturas de un látigo cepa: cada una es una sola línea que sale de `origin`.
 * Todas tienen los mismos comandos SVG, para que se pueda animar de una a otra.
 */
export interface VinePaths {
  readonly origin: BoxPoint
  /**
   * Cómo empieza la línea. `round`: extremo redondeado, para el que sale del cuerpo
   * o nace escondido detrás de la cabeza. `butt`: corte recto.
   */
  readonly linecap: 'round' | 'butt'
  /** Sujetando la baya en el suelo. */
  readonly ground: string
  /** Con la baya en la boca. */
  readonly hold: string
  /** La misma postura un poco movida, para que ondule mientras la sujeta. */
  readonly holdSway: string
}

export interface BulbasaurEatVines {
  /** Lado que vemos: va por delante del cuerpo y sujeta la baya por la derecha. */
  readonly near: VinePaths
  /** Lado de detrás: asoma por el borde de la cabeza y la sujeta por la izquierda. */
  readonly far: VinePaths
  /** Centro de la baya cuando la cogen del suelo. */
  readonly berryGround: BoxPoint
  /** Centro de la baya en la boca: la parte de arriba toca la boca abierta. */
  readonly berryHold: BoxPoint
  /** Ancho y alto de la baya, en % del recuadro. */
  readonly berrySize: number
  /** Grosor del contorno y del relleno del látigo (por defecto, los de Bulbasaur). */
  readonly outlineWidth?: number
  readonly fillWidth?: number
  /** Hasta qué altura la cabeza oculta el látigo de detrás (por defecto, 58). */
  readonly hideBehindMaxY?: number
  /** Si el de delante nace debajo de una hoja, hasta qué altura lo tapa el dibujo. */
  readonly nearHideBehindMaxY?: number
}

/**
 * Látigos cepa de Bulbasaur al comer, medidos sobre `bulbasaur-eat-bite.webp` y
 * `bulbasaur-eat-chew.webp` (el cuerpo y el bulbo están en el mismo sitio en los
 * dos, y también en los sucios). Como en el dibujo oficial, nacen en la base del
 * bulbo, por la parte de atrás:
 * - El de delante, en (80, 56), bajo el borde del bulbo.
 * - El de detrás nace en (22, 45), dentro de la cabeza, y se oculta donde la
 *   cabeza lo tapa con la silueta del propio dibujo (`hideBehindSrc` en
 *   `BulbasaurVine`). Así asoma justo por el borde de la cabeza (x ≈ 8 a la altura
 *   48 en los cuatro dibujos), sin corte, como si viniera de detrás. Baja en una
 *   sola curva, sin codo.
 *
 * La baya, en la boca, tiene el centro en (21, 71): su parte de arriba toca la boca
 * abierta (de y 63 a 71 en `bulbasaur-eat-bite.webp`), así que la muerde sin
 * levantar el cuello. Los dos látigos la sujetan por los lados, en espejo, un poco
 * por debajo del centro, con el capullo apoyado en ella, como dos manos. Al
 * subirla, la parte de abajo de cada látigo (el último punto de control, el final
 * de la curva y la punta) sube lo mismo que la baya (−3, −13), así que los dos
 * hacen el mismo movimiento, sin retorcerse ni irse hacia delante.
 *
 * Cada recorrido acaba en un tramo recto (`L`) de unas 13 unidades, en la misma
 * dirección que el final de la curva: ahí va el capullo, que es recto, y así la
 * piel sigue seguida, sin escalón.
 *
 * Si se cambian esos dibujos, hay que volver a medir los puntos de nacimiento y
 * dónde está la boca.
 */
export const BULBASAUR_EAT_VINES: BulbasaurEatVines = {
  near: {
    origin: { x: 80, y: 56 },
    linecap: 'round',
    ground: 'M 80 56 C 90 78, 57 92, 43 90 L 30 88',
    hold: 'M 80 56 C 88 80, 54 79, 40 77 L 27 75',
    holdSway: 'M 80 56 C 89 81, 54 80, 40 77 L 27 75',
  },
  far: {
    origin: { x: 22, y: 45 },
    linecap: 'round',
    ground: 'M 22 45 C -2 48, -7 90, 3 89 L 13 88',
    hold: 'M 22 45 C -2 47, -10 77, 0 76 L 10 75',
    holdSway: 'M 22 45 C -1 48, -10 77, 0 76 L 10 75',
  },
  berryGround: { x: 24, y: 84 },
  berryHold: { x: 21, y: 71 },
  berrySize: 26,
}

/** Ánimo de la criatura en los tramos con `Creature` durante «Comer». */
export function getEatDisplayMood(
  phase: 'appear' | 'sparkle',
  dirty = false,
): Mood {
  return {
    base: phase === 'sparkle' ? 'happy' : 'normal',
    dirty,
    hungry: false,
    unhappy: false,
    sleeping: false,
    peeking: false,
  }
}

export const SCRUB_GRID_SIZE = 8
const SCRUB_CELL_SIZE_PCT = 100 / SCRUB_GRID_SIZE
const MIN_CELL_ALPHA_RATIO = 0.15
export const SCRUB_HIT_RADIUS_PCT = 14

/**
 * Devuelve el ánimo que se dibuja debajo durante «Limpiar». Al celebrar, siempre
 * sonríe (incluso si sigue teniendo hambre) durante los 2 s del festejo; al terminar
 * la animación, `HomeScreen` vuelve a mostrar su cara real.
 */
export function getCleanDisplayMood(
  mood: Mood,
  phase: 'scrub' | 'celebrate',
): Mood {
  if (phase === 'celebrate') {
    return {
      base: 'happy',
      dirty: false,
      hungry: false,
      unhappy: false,
      sleeping: false,
      peeking: false,
    }
  }
  return {
    ...mood,
    dirty: false,
    sleeping: false,
    peeking: false,
  }
}

/**
 * Devuelve el ánimo visible durante «Mimar». Si está sucia, conserva siempre su
 * aspecto sucio y solo salen los corazones. Si está limpia, sonríe (incluso si
 * tiene hambre) durante las caricias y los 2 s del festejo; al terminar,
 * `HomeScreen` vuelve a mostrar su cara real.
 */
export function getPetDisplayMood(
  mood: Mood,
  hasInteracted: boolean,
  phase: 'petting' | 'celebrate',
): Mood {
  if (mood.dirty) {
    return {
      ...mood,
      sleeping: false,
      peeking: false,
    }
  }
  if (hasInteracted || phase === 'celebrate') {
    return {
      base: 'happy',
      dirty: false,
      hungry: false,
      unhappy: false,
      sleeping: false,
      peeking: false,
    }
  }
  return {
    ...mood,
    sleeping: false,
    peeking: false,
  }
}

/** Elipse conservadora centrada en la criatura como respaldo antes de muestrear el sprite. */
export function getDefaultCreatureCells(): Set<number> {
  const cells = new Set<number>()
  for (let row = 0; row < SCRUB_GRID_SIZE; row++) {
    for (let col = 0; col < SCRUB_GRID_SIZE; col++) {
      const cx = (col + 0.5) * SCRUB_CELL_SIZE_PCT
      const cy = (row + 0.5) * SCRUB_CELL_SIZE_PCT
      const dx = (cx - 50) / 34
      const dy = (cy - 54) / 36
      if (dx * dx + dy * dy <= 1) {
        cells.add(row * SCRUB_GRID_SIZE + col)
      }
    }
  }
  return cells
}

/**
 * Obtiene las celdas de la rejilla `8×8` cubiertas por la silueta real del sprite
 * (al menos un 15 % de píxeles con alfa > 40).
 */
export function extractSpriteCells(
  rgbaData: Uint8ClampedArray,
  width: number,
  height: number,
): Set<number> {
  const cells = new Set<number>()
  const cellW = width / SCRUB_GRID_SIZE
  const cellH = height / SCRUB_GRID_SIZE

  for (let row = 0; row < SCRUB_GRID_SIZE; row++) {
    const y0 = Math.floor(row * cellH)
    const y1 = Math.floor((row + 1) * cellH)
    for (let col = 0; col < SCRUB_GRID_SIZE; col++) {
      const x0 = Math.floor(col * cellW)
      const x1 = Math.floor((col + 1) * cellW)
      let opaque = 0
      let total = 0
      for (let y = y0; y < y1; y += 2) {
        for (let x = x0; x < x1; x += 2) {
          total += 1
          if (rgbaData[(y * width + x) * 4 + 3] > 40) {
            opaque += 1
          }
        }
      }
      if (total > 0 && opaque / total >= MIN_CELL_ALPHA_RATIO) {
        cells.add(row * SCRUB_GRID_SIZE + col)
      }
    }
  }

  return cells.size > 0 ? cells : getDefaultCreatureCells()
}

/**
 * Devuelve únicamente las celdas objetivo de la criatura alcanzadas por el punto
 * `(xPct, yPct)`. Frotar fuera de la criatura devuelve `[]` y no suma progreso.
 */
export function getHitCellsAtPoint(
  xPct: number,
  yPct: number,
  targetCells: ReadonlySet<number>,
  radiusPct = SCRUB_HIT_RADIUS_PCT,
): number[] {
  const hits: number[] = []
  for (const cell of targetCells) {
    const row = Math.floor(cell / SCRUB_GRID_SIZE)
    const col = cell % SCRUB_GRID_SIZE
    const cx = (col + 0.5) * SCRUB_CELL_SIZE_PCT
    const cy = (row + 0.5) * SCRUB_CELL_SIZE_PCT
    if (Math.hypot(xPct - cx, yPct - cy) <= radiusPct) {
      hits.push(cell)
    }
  }
  return hits
}

export interface TearEyeSpec {
  readonly x0: number
  readonly x1: number
  readonly y: number
  readonly dropLength: number
  readonly looseDrop?: {
    readonly dx: number
    readonly dy: number
    readonly scale?: number
  }
}

export interface CreatureTearsSpec {
  readonly leftEye: TearEyeSpec
  readonly rightEye: TearEyeSpec
}

/**
 * Tamaño del cuadro de la criatura en la casa (#25), en % del ancho de la pantalla.
 * La adulta y la mega comparten el 80 %; los pies se apoyan siempre a la misma altura.
 */
export const HOME_CREATURE_SIZE_CLASS: Readonly<Record<Stage, string>> = {
  1: 'w-[43cqw] aspect-square',
  2: 'w-[50cqw] aspect-square',
  3: 'w-[80cqw] aspect-square',
}

/**
 * Coordenadas de los ojos para `SadTears` en evoluciones por capas (en % del cuadro).
 * Se irán añadiendo al aprobar cada evolución; de momento, solo Ivysaur (#25).
 */
export const CREATURE_TEARS_POSITION: Partial<
  Record<SpeciesId, Partial<Record<Stage, CreatureTearsSpec>>>
> = {
  bulbasaur: {
    2: {
      leftEye: { x0: 9.0, x1: 12.8, y: 53.7, dropLength: 6.2 },
      rightEye: {
        x0: 27.1,
        x1: 37.9,
        y: 54.2,
        dropLength: 7.0,
        looseDrop: { dx: -1.7, dy: 2.1, scale: 1 },
      },
    },
  },
}

/** Devuelve dónde colocar las lágrimas reutilizables para una especie y fase. */
export function getCreatureTearsPosition(
  species: SpeciesId,
  stage: Stage,
): CreatureTearsSpec | null {
  return CREATURE_TEARS_POSITION[species]?.[stage] ?? null
}

export const BULBASAUR_EAT_VINES_BY_STAGE: Partial<
  Record<Stage, BulbasaurEatVines>
> = {
  2: {
    near: {
      origin: { x: 56, y: 48 },
      linecap: 'round',
      ground: 'M 56 48 C 80 76, 55 88, 42 86 L 31 84',
      hold: 'M 56 48 C 80 75, 52 75, 39 73 L 28 71',
      holdSway: 'M 56 48 C 81 76, 52 76, 39 73 L 28 71',
    },
    far: {
      origin: { x: 20, y: 51 },
      linecap: 'round',
      ground: 'M 20 51 C -4 53, -8 88.2, 3.6 86 L 14 84',
      hold: 'M 20 51 C -4 53, -10 75, 0.6 73 L 11 71',
      holdSway: 'M 20 51 C -3 54, -10 75, 0.6 73 L 11 71',
    },
    berryGround: { x: 25, y: 80 },
    berryHold: { x: 22, y: 67 },
    berrySize: 23,
    hideBehindMaxY: 60,
    nearHideBehindMaxY: 54.3,
  },
}

export function getBulbasaurEatVines(stage: Stage): BulbasaurEatVines {
  return BULBASAUR_EAT_VINES_BY_STAGE[stage] ?? BULBASAUR_EAT_VINES
}

/**
 * Resuelve la fase visual disponible para una criatura con sprites completos (no por capas).
 * Las fases aún sin arte completo caen a la fase 1 (bebé).
 */
export function resolveAvailableStage(_stage: Stage): Stage {
  return 1
}
