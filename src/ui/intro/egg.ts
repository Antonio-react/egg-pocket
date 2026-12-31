/** El huevo de la intro: su forma, cómo rueda y por dónde baja. */
import {
  clamp,
  during,
  lerp,
  smooth,
  spinAround,
  spinForward,
  spinRight,
  STILL,
} from './math.ts'
import type { Turn } from './math.ts'

type Point = readonly [x: number, y: number]
type Point3d = readonly [x: number, y: number, z: number]

/** Una mancha de la cáscara: relleno, borde y contorno. */
export type Spot = readonly [fill: string, stroke: string, outline: string]

/** Un punto pegado al huevo y hacia dónde mira ahí la cáscara. */
interface Spot3dPoint {
  p: Point3d
  n: Point3d
}

/** Una mancha pegada al huevo. */
export interface Spot3d {
  fill: string
  stroke: string
  points: Spot3dPoint[]
}

/** Un punto del contorno: radio a esa altura y hacia dónde mira la cáscara. */
interface ProfilePoint {
  r: number
  h: number
  nr: number
  nh: number
}

/** Lo que ocupan las piezas recortadas del icono, en sus medidas (1024 px). */
export const BOX = { x: 244, y: 162, w: 536, h: 730 }
export const EGG = { cx: 512, cy: 600, width: 508, bottom: 877 }
export const EGG_OUTLINE =
  'M258 612 C258 440 362 279 510 279 C652 279 766 440 766 612 C766 772 652 877 512 877 C370 877 258 772 258 612 Z'
/** Cómo está la cáscara de arriba con el huevo cerrado: 80 px más abajo y girada. */
export const CLOSED = { x: -4, y: 80, angle: 0.1 }
export const HINGE = { x: 266, y: 502 }
export const CRACK: readonly Point[] = [
  [259, 540],
  [277, 511],
  [308, 553],
  [352, 533],
  [400, 587],
  [463, 557],
  [516, 591],
  [562, 563],
  [620, 597],
  [668, 532],
  [713, 550],
  [764, 545],
]
/** Las manchas de la cáscara de abajo. */
export const LOWER_SPOTS: readonly Spot[] = [
  [
    '#9fd5a1',
    '#5c8263',
    'M330 671 Q352 668 362 676 L416 716 Q429 727 427 742 L419 792 Q414 806 398 804 Q374 800 350 780 L320 750 Q309 738 312 722 L318 690 Q321 674 330 671 Z',
  ],
  [
    '#8ccbe0',
    '#4b6f82',
    'M686 659 Q698 657 701 670 L707 716 Q709 730 700 742 L664 783 Q654 793 640 794 L604 794 Q590 792 588 778 L588 736 Q590 716 604 704 L640 679 Q664 662 686 659 Z',
  ],
  [
    '#fbb086',
    '#9d6350',
    'M404 643 Q416 643 428 653 Q436 664 431 681 Q424 691 408 687 Q392 678 391 662 Q393 645 404 643 Z',
  ],
  [
    '#84b58c',
    '#50745a',
    'M729 586 Q740 590 742 604 Q742 622 729 631 Q717 626 716 610 Q718 592 729 586 Z',
  ],
  [
    '#7fb6cb',
    '#4b6f82',
    'M546 808 Q560 810 560 817 Q552 827 538 825 Q530 820 534 814 Q540 808 546 808 Z',
  ],
]
/** Las de la cáscara de arriba, con el huevo abierto. */
export const UPPER_SPOTS: readonly Spot[] = [
  [
    '#9fd5a1',
    '#5c8263',
    'M344 262 L370 253 Q381 253 383 266 L383 312 Q380 326 370 337 L340 364 Q326 372 310 370 Q298 362 297 345 Q302 314 318 288 Q330 268 344 262 Z',
  ],
  [
    '#fbb086',
    '#9d6350',
    'M572 214 Q590 211 604 218 Q632 234 650 262 Q654 276 648 292 Q640 306 622 304 L588 294 Q572 286 566 268 L560 236 Q561 218 572 214 Z',
  ],
  [
    '#9fd5a1',
    '#5c8263',
    'M356 371 Q368 374 367 386 Q362 400 351 402 Q341 396 343 384 Q348 374 356 371 Z',
  ],
]

/** Lo que baja el huevo desde su centro hasta el suelo según lo girado que esté. */
export const support = (() => {
  const points: Point[] = []
  const cubic = (a: Point, b: Point, c: Point, d: Point) => {
    for (let i = 0; i < 24; i++) {
      const p = i / 24
      const q = 1 - p
      const at = (k: 0 | 1) =>
        q ** 3 * a[k] +
        3 * q * q * p * b[k] +
        3 * q * p * p * c[k] +
        p ** 3 * d[k]
      points.push([at(0), at(1)])
    }
  }
  cubic([258, 612], [258, 440], [362, 279], [510, 279])
  cubic([510, 279], [652, 279], [766, 440], [766, 612])
  cubic([766, 612], [766, 772], [652, 877], [512, 877])
  cubic([512, 877], [370, 877], [258, 772], [258, 612])
  return (angle: number) =>
    Math.max(
      ...points.map(
        ([x, y]) =>
          (x - EGG.cx) * Math.sin(angle) + (y - EGG.cy) * Math.cos(angle),
      ),
    )
})()

// --- El huevo como volumen, para que ruede de verdad ---
// Medidas desde su centro: x a la derecha, y hacia abajo, z hacia quien mira.
/** Medio contorno del huevo, de arriba abajo: radio `r` a la altura `h` y hacia dónde mira la cáscara. */
const PROFILE: readonly ProfilePoint[] = (
  [
    [
      [0, -321],
      [140, -321],
      [254, -160],
      [254, 12],
    ],
    [
      [254, 12],
      [254, 172],
      [140, 277],
      [0, 277],
    ],
  ] as const
).flatMap(([a, b, c, d]) =>
  Array.from({ length: 49 }, (_, i) => {
    const p = i / 48
    const q = 1 - p
    const at = (k: 0 | 1) =>
      q ** 3 * a[k] +
      3 * q * q * p * b[k] +
      3 * q * p * p * c[k] +
      p ** 3 * d[k]
    const slope = (k: 0 | 1) =>
      q * q * (b[k] - a[k]) + 2 * q * p * (c[k] - b[k]) + p * p * (d[k] - c[k])
    const long = Math.hypot(slope(0), slope(1)) || 1
    return { r: at(0), h: at(1), nr: slope(1) / long, nh: -slope(0) / long }
  }),
)
/** El contorno a una altura cualquiera, entre los dos puntos más cercanos. */
const profileAt = (h: number) => {
  const i = clamp(
    PROFILE.findIndex((p) => p.h >= h),
    1,
    PROFILE.length - 1,
  )
  const [a, b] = [PROFILE[i - 1], PROFILE[i]]
  const p = clamp((h - a.h) / (b.h - a.h || 1))
  return {
    r: lerp(a.r, b.r, p),
    nr: lerp(a.nr, b.nr, p),
    nh: lerp(a.nh, b.nh, p),
  }
}

/** El punto del borde del huevo que más sobresale hacia (ex, ey), y cuánto. */
export function rimPoint(m: Turn, ex: number, ey: number) {
  const c = m[1] * ex + m[4] * ey
  const s = Math.sqrt(Math.max(1e-9, 1 - c * c))
  let best = PROFILE[0]
  let far = -Infinity
  for (const p of PROFILE) {
    const reach = p.h * c + p.r * s
    if (reach > far) {
      far = reach
      best = p
    }
  }
  const k = best.r / s
  return {
    x: best.h * m[1] + k * (ex - c * m[1]),
    y: best.h * m[4] + k * (ey - c * m[4]),
    far,
  }
}

/** Las manchas del icono, pegadas a la cáscara, y otras tantas por detrás. */
export function createSpots3d(): Spot3d[] {
  const outline = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  const lift = ([fill, stroke, d]: Spot, isUpper: boolean): Spot3d => {
    outline.setAttribute('d', d)
    const long = outline.getTotalLength()
    const points = Array.from({ length: 36 }, (_, i): Spot3dPoint => {
      let { x, y } = outline.getPointAtLength((i / 36) * long)
      if (isUpper) {
        const dx = x - HINGE.x
        const dy = y - HINGE.y
        x =
          HINGE.x +
          CLOSED.x +
          dx * Math.cos(CLOSED.angle) -
          dy * Math.sin(CLOSED.angle)
        y =
          HINGE.y +
          CLOSED.y +
          dx * Math.sin(CLOSED.angle) +
          dy * Math.cos(CLOSED.angle)
      }
      const p = profileAt(y - EGG.cy)
      const side = clamp((x - EGG.cx) / p.r, -1, 1)
      const front = Math.sqrt(1 - side * side)
      return {
        p: [side * p.r, y - EGG.cy, front * p.r],
        n: [side * p.nr, p.nh, front * p.nr],
      }
    })
    return { fill, stroke, points }
  }
  const front = [
    ...LOWER_SPOTS.map((s) => lift(s, false)),
    ...UPPER_SPOTS.map((s) => lift(s, true)),
  ]
  const turn = ([x, y, z]: Point3d): Point3d => [-x, y, -z]
  const back = front.map((s, i) => ({
    fill: front[(i + 1) % front.length].fill,
    stroke: front[(i + 1) % front.length].stroke,
    points: s.points.map(({ p, n }) => ({ p: turn(p), n: turn(n) })),
  }))
  return [...front, ...back]
}

// --- El camino del huevo ---
/** Inclinado por el viento justo antes de caer, y tumbado al pasarse de largo. */
export const LEAN = 0.16
export const FALLEN = 0.95
/**
 * [momento de la bajada, x, y, tamaño]. Baja por la colina, se mete detrás de la pequeña, la sube y llega a su sitio.
 * Crece cada vez más deprisa, porque se acerca. Las `y` que faltan se calculan con la forma del suelo.
 */
export const PATH: readonly (readonly [
  number,
  number | null,
  number | null,
  number,
])[] = [
  [0, 0, null, 0.28],
  [0.2, 0.245, 0.5, 0.3],
  [0.38, 0.33, 0.54, 0.35],
  [0.54, 0.43, 0.605, 0.42],
  [0.67, 0.515, 0.68, 0.51],
  [0.77, 0.58, null, 0.61],
  [0.87, 0.655, null, 0.77],
  [1, null, 0.755, 1],
]
/** En qué paso del camino está el hueco entre las colinas y en cuál lo alto de la pequeña. */
const VALLEY = 5
const TOP = 6
/**
 * El hueco entre las dos colinas. Al llegar a la pequeña (`from`) sigue bajando por detrás hasta `low` y la sube
 * hasta `to`. `depth` es cuánto baja de más, en partes de lo que mide el huevo al final.
 * Solo cambia la altura: ni el resto de la bajada ni el giro dependen de esto.
 */
export const DIP = { from: 0.71, low: 0.81, to: 0.89, depth: 0.16 }
/** La altura de la colina pequeña en cada punto. */
export const meadowAt = (x: number, W: number, H: number, eggWidth: number) =>
  H * 0.755 - eggWidth * 0.13 + ((x - W / 2) / W) ** 2 * 0.16 * W
/** La altura de la colina grande, en partes de la pantalla. */
export const crestAt = (p: number) =>
  0.475 +
  0.62 * (p - 0.12) ** 2 * (p < 0.12 ? 1.2 : 0.42) +
  Math.max(0, p - 0.12) * 0.1

/** Dónde está el huevo y cuánto mide en cada momento de la bajada (`p`, de 0 a 1). */
export function pathAt(p: number, W: number, H: number, eggWidth: number) {
  const keys = PATH.map(([at, x, y, size]) => [
    at,
    (x ?? 0) * W,
    (y ?? 0) * H,
    size * eggWidth,
  ])
  keys[0][1] = 0.2 * W + LEAN * 0.4 * keys[0][3]
  keys[0][2] = crestAt(0.2) * H + keys[0][3] * 0.1
  keys[VALLEY][2] =
    meadowAt(keys[VALLEY][1], W, H, eggWidth) + keys[VALLEY][3] * 0.2
  keys[TOP][2] = meadowAt(keys[TOP][1], W, H, eggWidth) + 2
  keys[keys.length - 1][1] = W / 2 + FALLEN * 0.5 * eggWidth
  let i = 0
  while (i < keys.length - 2 && p > keys[i + 1][0]) i++
  const [a, b] = [keys[i], keys[i + 1]]
  const gap = b[0] - a[0]
  const u = clamp((p - a[0]) / gap)
  // Curva suave que pasa por todos los puntos, parada al principio y al final.
  const pull = (j: number, k: number) =>
    j === 0 || j === keys.length - 1
      ? 0
      : (keys[j + 1][k] - keys[j - 1][k]) / (keys[j + 1][0] - keys[j - 1][0])
  const value = (k: number) =>
    (1 + 2 * u) * (1 - u) ** 2 * a[k] +
    u * (1 - u) ** 2 * gap * pull(i, k) +
    u * u * (3 - 2 * u) * b[k] +
    u * u * (u - 1) * gap * pull(i + 1, k)
  const dip =
    smooth(during(p, [DIP.from, DIP.low])) *
    (1 - smooth(during(p, [DIP.low, DIP.to])))
  return {
    x: value(1),
    y: value(2) + dip * DIP.depth * eggWidth,
    size: value(3),
  }
}

/**
 * Cómo está girado el huevo en cada momento de la bajada. Se calcula hacia atrás, desde que queda tumbado:
 * gira lo que avanza, así que no patina. De paso ajusta un poco el giro para que arriba empiece de pie.
 */
export function createRoll(): Turn[] {
  const STEPS = 210
  const steps: Point[] = []
  for (let i = STEPS; i > 0; i--) {
    const now = pathAt(i / STEPS, 440, 763, 244)
    const before = pathAt((i - 1) / STEPS, 440, 763, 244)
    const radius = (now.size + before.size) / 4
    steps.push([
      (now.x - before.x) / radius,
      (1 / before.size - 1 / now.size) * 244,
    ])
  }
  // Un paso hacia atrás: lo que rueda a la derecha, lo que rueda hacia quien mira y un poco de peonza.
  const undo = (
    m: Turn,
    dx: number,
    dz: number,
    part: number,
    [side, front, twist]: Point3d,
  ) =>
    spinRight(
      -dx * side,
      spinForward(-dz * front, spinAround(-twist * part, m)),
    )
  // Para buscar el ajuste basta con pasos más largos.
  const rough: Point[] = []
  for (let i = 0; i < STEPS; i += 5)
    rough.push(
      steps
        .slice(i, i + 5)
        .reduce<Point>(([a, b], [dx, dz]) => [a + dx, b + dz], [0, 0]),
    )
  let best: { cost: number; fit: Point3d } = { cost: Infinity, fit: [1, 1, 0] }
  for (let side = 0.9; side < 1.31; side += 0.1) {
    for (let front = 0.8; front < 2.21; front += 0.1) {
      for (let twist = -1.6; twist < 1.61; twist += 0.2) {
        const fit: Point3d = [side, front, twist]
        let m = spinRight(FALLEN, STILL)
        for (const [dx, dz] of rough) m = undo(m, dx, dz, 1 / rough.length, fit)
        const error = Math.hypot(
          m[1] + Math.sin(LEAN),
          m[4] - Math.cos(LEAN),
          m[7],
        )
        const cost = error + 0.06 * Math.abs(twist) + 0.1 * Math.abs(side - 1)
        if (cost < best.cost) best = { cost, fit }
      }
    }
  }
  const all = [spinRight(FALLEN, STILL)]
  for (const [dx, dz] of steps)
    all.push(undo(all[all.length - 1], dx, dz, 1 / STEPS, best.fit))
  all.reverse()
  // Lo que aún falte para empezar de pie se reparte por toda la bajada.
  const [ax, ay, az] = [all[0][1], all[0][4], all[0][7]]
  const [bx, by] = [-Math.sin(LEAN), Math.cos(LEAN)]
  const axis = [-az * by, az * bx, ax * by - ay * bx]
  const long = Math.hypot(...axis) || 1
  const [x, y, z] = axis.map((v) => v / long)
  const missing = Math.atan2(long, ax * bx + ay * by)
  return all.map((m, i) => {
    const a = missing * (1 - smooth(i / STEPS))
    const c = Math.cos(a)
    const s = Math.sin(a)
    const k = 1 - c
    const fix = [
      c + x * x * k,
      x * y * k - z * s,
      x * z * k + y * s,
      y * x * k + z * s,
      c + y * y * k,
      y * z * k - x * s,
      z * x * k - y * s,
      z * y * k + x * s,
      c + z * z * k,
    ]
    return m.map((_, n) => {
      const row = n - (n % 3)
      return (
        fix[row] * m[n % 3] +
        fix[row + 1] * m[3 + (n % 3)] +
        fix[row + 2] * m[6 + (n % 3)]
      )
    })
  })
}
