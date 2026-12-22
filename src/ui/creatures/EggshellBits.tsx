import type { SpeciesId, TimeOfDay } from '../../game/types.ts'
import { getEggshellAsset } from './assets.ts'

export interface EggshellBitsProps {
  species: SpeciesId
  timeOfDay?: TimeOfDay
}

/**
 * Trozos de la cáscara del huevo en el suelo, a los lados de la criatura recién
 * nacida, en estilo anime WebP fiel al diseño de cada huevo.
 */
export function EggshellBits({
  species,
  timeOfDay = 'day',
}: EggshellBitsProps) {
  const isNight = timeOfDay === 'night'

  return (
    <img
      src={getEggshellAsset(species)}
      alt=""
      aria-hidden="true"
      data-accent="eggshell"
      draggable={false}
      decoding="async"
      className={`pointer-events-none absolute inset-0 h-full w-full origin-[50%_94%] scale-[1.35] object-contain ${
        isNight ? 'brightness-[0.82] saturate-[0.92]' : ''
      }`.trim()}
    />
  )
}
