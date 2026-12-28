import type { EnergyState, Timestamp } from './types.ts'

/** Energía máxima de una criatura. */
export const MAX_ENERGY = 5

/** Lo que tarda en recuperar 1 punto (2 horas), igual de día que de noche. */
export const ENERGY_RECHARGE_MS = 2 * 60 * 60 * 1000

/** Suma lo recuperado hasta `now` y conserva el rato que ya lleva de la siguiente. */
function recharge(state: EnergyState, now: Timestamp): EnergyState {
  const saved = Math.min(MAX_ENERGY, Math.max(0, Math.trunc(state.current)))
  const elapsedMs = Math.max(0, now - state.updatedAt)
  const recovered = Math.floor(elapsedMs / ENERGY_RECHARGE_MS)

  if (saved + recovered >= MAX_ENERGY) {
    // Llena no acumula tiempo: la espera empieza al gastar.
    return { current: MAX_ENERGY, updatedAt: Math.max(state.updatedAt, now) }
  }

  return {
    current: saved + recovered,
    updatedAt: state.updatedAt + recovered * ENERGY_RECHARGE_MS,
  }
}

/** Energía que tiene en `now`, contando la recuperada (entero de 0 a 5). */
export function getCurrentEnergy(state: EnergyState, now: Timestamp): number {
  return recharge(state, now).current
}

/** Milisegundos que faltan para el siguiente punto, o `null` si ya tiene el máximo. */
export function getNextEnergyRemainingMs(
  state: EnergyState,
  now: Timestamp,
): number | null {
  const { current, updatedAt } = recharge(state, now)

  return current >= MAX_ENERGY ? null : updatedAt + ENERGY_RECHARGE_MS - now
}

/**
 * Gasta 1 de energía al empezar un minijuego o un combate. Si no le queda,
 * devuelve el estado sin cambios.
 */
export function spendEnergy(state: EnergyState, now: Timestamp): EnergyState {
  const recharged = recharge(state, now)

  if (recharged.current <= 0) {
    return state
  }

  return { ...recharged, current: recharged.current - 1 }
}
