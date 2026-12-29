/** Generador de azar: con la misma semilla da siempre los mismos números. */
export interface Rng {
  /** Siguiente entero al azar entre `min` y `max`, los dos incluidos. */
  nextInt: (min: number, max: number) => number
}

/** Cuántos valores distintos caben en 32 bits. */
const UINT32_RANGE = 2 ** 32

/**
 * Crea un generador a partir de una semilla entera. Usa el algoritmo mulberry32,
 * que solo hace operaciones de 32 bits y por eso da lo mismo en cualquier móvil
 * y en el servidor. No sirve para nada secreto, como contraseñas.
 *
 * Si se cambia el algoritmo, los combates ya jugados dejan de poder repetirse.
 */
export function createRng(seed: number): Rng {
  if (!Number.isInteger(seed)) {
    throw new RangeError(`La semilla tiene que ser un entero: ${seed}`)
  }

  let state = seed >>> 0

  function nextUint32(): number {
    state = (state + 0x6d2b79f5) >>> 0
    let mixed = state
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1)
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)
    return (mixed ^ (mixed >>> 14)) >>> 0
  }

  return {
    nextInt(min, max) {
      const size = max - min + 1
      if (
        !Number.isInteger(min) ||
        !Number.isInteger(max) ||
        size < 1 ||
        size > UINT32_RANGE
      ) {
        throw new RangeError(`Rango no válido: de ${min} a ${max}`)
      }

      return min + Math.floor((nextUint32() / UINT32_RANGE) * size)
    },
  }
}
