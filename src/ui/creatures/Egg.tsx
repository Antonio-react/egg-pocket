import { getSpecies } from '../../game/data/species.ts'
import type { SpeciesId } from '../../game/types.ts'
import { getEggAsset } from './assets.ts'
import { Campfire } from './Campfire.tsx'

export interface EggProps {
  species: SpeciesId
  warming?: boolean
  readyToHatch?: boolean
  showCampfire?: boolean
  className?: string
  animated?: boolean
}

/**
 * Huevo estilo anime diferenciado por especie mediante sprite WebP transparente,
 * con opción de mostrar la fogata debajo.
 */
export function Egg({
  species,
  warming = false,
  readyToHatch = false,
  showCampfire = true,
  className = '',
  animated = true,
}: EggProps) {
  const speciesName = getSpecies(species).name
  const src = getEggAsset(species)

  const eggAnimation = !animated
    ? ''
    : readyToHatch
      ? 'animate-egg-hatch'
      : warming
        ? 'animate-egg-warm'
        : 'animate-egg-idle'

  const statusLabel = readyToHatch
    ? `Huevo de ${speciesName} listo para eclosionar`
    : warming
      ? `Huevo de ${speciesName} calentándose`
      : `Huevo de ${speciesName}`

  const eggVisual = (
    <div
      className={`relative inline-flex select-none items-center justify-center ${
        showCampfire ? 'z-10 h-28 w-28' : className || 'h-32 w-32'
      }`.trim()}
    >
      <img
        src={src}
        alt={statusLabel}
        draggable={false}
        decoding="async"
        className={`h-full w-full object-contain ${eggAnimation}`.trim()}
      />
      {readyToHatch && (
        <svg
          viewBox="0 0 128 128"
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 h-full w-full ${
            animated ? 'animate-anime-twinkle' : ''
          }`.trim()}
        >
          <path
            d="M 103 22 Q 104.5 27 110 28.5 Q 104.5 30 103 35 Q 101.5 30 96 28.5 Q 101.5 27 103 22 Z"
            fill="#ffd95a"
            stroke="#e59a16"
            strokeWidth="1.2"
          />
          <path
            d="M 22 34 Q 23 38 27 39 Q 23 40 22 44 Q 21 40 17 39 Q 21 38 22 34 Z"
            fill="#ffd95a"
            stroke="#e59a16"
            strokeWidth="1"
          />
        </svg>
      )}
    </div>
  )

  if (!showCampfire) {
    return eggVisual
  }

  return (
    <div
      className={`relative inline-flex flex-col items-center justify-end ${className}`.trim()}
    >
      {warming && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 h-14 w-28 rounded-full bg-amber-400/25 blur-md"
        />
      )}
      {eggVisual}
      <div className="-mt-10">
        <Campfire lit={warming} animated={animated} className="h-24 w-28" />
      </div>
    </div>
  )
}
