import { getSpecies } from '../../game/data/species.ts'
import type { SpeciesId } from '../../game/types.ts'
import { EggSvg } from './anime/EggSvg.tsx'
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
 * Huevo SVG vectorial estilo anime diferenciado por especie, con opción de mostrar la fogata debajo.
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

  const eggAnimation = !animated
    ? undefined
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

  const eggSvg = (
    <svg
      viewBox="0 0 128 128"
      role="img"
      aria-label={statusLabel}
      className={
        showCampfire ? 'relative z-10 h-28 w-28' : className || 'h-32 w-32'
      }
    >
      <g className={eggAnimation}>
        <EggSvg species={species} />
      </g>
      {readyToHatch && (
        <g
          aria-hidden="true"
          className={animated ? 'animate-anime-twinkle' : undefined}
        >
          <path
            d="M 103 24 Q 104.5 29 110 30.5 Q 104.5 32 103 37 Q 101.5 32 96 30.5 Q 101.5 29 103 24 Z"
            fill="#ffd95a"
            stroke="#e59a16"
            strokeWidth="1.2"
          />
          <path
            d="M 22 36 Q 23 40 27 41 Q 23 42 22 46 Q 21 42 17 41 Q 21 40 22 36 Z"
            fill="#ffd95a"
            stroke="#e59a16"
            strokeWidth="1"
          />
        </g>
      )}
    </svg>
  )

  if (!showCampfire) {
    return eggSvg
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
      {eggSvg}
      <div className="-mt-5">
        <Campfire lit={warming} animated={animated} className="h-18 w-28" />
      </div>
    </div>
  )
}
