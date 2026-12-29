/** Cuentas pequeñas que usa el dibujo de la intro. */
import { createRng } from '../../game/rng.ts'

/** Un momento de la intro: del segundo en que empieza al que acaba. */
export type Span = readonly [start: number, end: number]

export const TAU = Math.PI * 2

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

export const lerp = (a: number, b: number, p: number) => a + (b - a) * p

/** Cuánto ha pasado de ese momento: 0 antes de empezar y 1 al acabar. */
export const during = (t: number, [a, b]: Span) => clamp((t - a) / (b - a))

/** Arranca despacio y frena al llegar. */
export const smooth = (p: number) => p * p * (3 - 2 * p)

/** Se pasa un poco de largo y vuelve. */
export const easeOutBack = (p: number) =>
  1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2

const RNG_MAX = 2 ** 32 - 1

/** Números de 0 a 1 siempre iguales, para que la escena salga siempre igual. */
export function createRandom(seed: number): () => number {
  const rng = createRng(seed)
  return () => rng.nextInt(0, RNG_MAX) / 2 ** 32
}

/** Un giro en tres dimensiones: 9 números, en 3 filas de 3. */
export type Turn = readonly number[]

export const spinRight = (a: number, m: Turn): Turn => {
  const c = Math.cos(a)
  const s = Math.sin(a)
  return [
    c * m[0] - s * m[3],
    c * m[1] - s * m[4],
    c * m[2] - s * m[5],
    s * m[0] + c * m[3],
    s * m[1] + c * m[4],
    s * m[2] + c * m[5],
    m[6],
    m[7],
    m[8],
  ]
}
export const spinForward = (a: number, m: Turn): Turn => {
  const c = Math.cos(a)
  const s = Math.sin(a)
  return [
    m[0],
    m[1],
    m[2],
    c * m[3] + s * m[6],
    c * m[4] + s * m[7],
    c * m[5] + s * m[8],
    c * m[6] - s * m[3],
    c * m[7] - s * m[4],
    c * m[8] - s * m[5],
  ]
}
export const spinAround = (a: number, m: Turn): Turn => {
  const c = Math.cos(a)
  const s = Math.sin(a)
  return [
    c * m[0] + s * m[6],
    c * m[1] + s * m[7],
    c * m[2] + s * m[8],
    m[3],
    m[4],
    m[5],
    c * m[6] - s * m[0],
    c * m[7] - s * m[1],
    c * m[8] - s * m[2],
  ]
}
export const STILL: Turn = [1, 0, 0, 0, 1, 0, 0, 0, 1]
