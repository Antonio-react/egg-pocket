import type { MoonPhase, MoonPhaseId, Timestamp } from './types.ts'

/** Luna nueva de referencia astronómica (6 de enero de 2000 a las 18:14 UTC). */
export const KNOWN_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0)

/** Duración media del mes sinódico (~29,530588853 días en milisegundos). */
export const SYNODIC_MONTH_MS = 2_551_442_877

export const MOON_PHASES: ReadonlyArray<{
  readonly id: MoonPhaseId
  readonly label: string
}> = [
  { id: 'new', label: 'Nueva' },
  { id: 'waxing-crescent', label: 'Creciente' },
  { id: 'first-quarter', label: 'Cuarto creciente' },
  { id: 'waxing-gibbous', label: 'Casi llena' },
  { id: 'full', label: 'Llena' },
  { id: 'waning-gibbous', label: 'Empieza a menguar' },
  { id: 'last-quarter', label: 'Cuarto menguante' },
  { id: 'waning-crescent', label: 'Menguante' },
]

function buildMoonPhase(
  phaseIndex: MoonPhase['phaseIndex'],
  phaseDeg: number,
  ratio: number,
): MoonPhase {
  const meta = MOON_PHASES[phaseIndex]
  const illuminationPercent = Math.round(
    ((1 - Math.cos(ratio * 2 * Math.PI)) / 2) * 100,
  )

  return {
    id: meta.id,
    label: meta.label,
    phaseIndex,
    phaseDeg,
    illuminationPercent,
    waxing: phaseDeg < 180,
  }
}

/**
 * Calcula la fase real aproximada de la luna para la fecha `now` usando el ciclo sinódico
 * medio (~29,53 días). No requiere red y produce el mismo resultado para todos los jugadores.
 */
export function getMoonPhase(now: Timestamp): MoonPhase {
  const elapsed = now - KNOWN_NEW_MOON_MS
  const remainder = elapsed % SYNODIC_MONTH_MS
  const cycleMs = remainder < 0 ? remainder + SYNODIC_MONTH_MS : remainder
  const ratio = cycleMs / SYNODIC_MONTH_MS
  const phaseDeg = Math.round(ratio * 360) % 360
  const phaseIndex = (Math.floor(ratio * 8 + 0.5) %
    8) as MoonPhase['phaseIndex']

  return buildMoonPhase(phaseIndex, phaseDeg, ratio)
}

/** Devuelve la fase representativa asociada a un identificador discreto (útil en vistas previas). */
export function getMoonPhaseById(id: MoonPhaseId): MoonPhase {
  const index = MOON_PHASES.findIndex((phase) => phase.id === id)
  const phaseIndex = (index === -1 ? 0 : index) as MoonPhase['phaseIndex']
  const ratio = phaseIndex / 8
  return buildMoonPhase(phaseIndex, phaseIndex * 45, ratio)
}
