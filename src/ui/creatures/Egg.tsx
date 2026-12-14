import { getSpecies } from '../../game/data/species.ts'
import type { SpeciesId } from '../../game/types.ts'
import { Campfire } from './Campfire.tsx'
import { PixelSvgPaths } from './PixelSvgPaths.tsx'
import { getEggSprite } from './sprites/index.ts'

export interface EggProps {
  species: SpeciesId
  warming?: boolean
  readyToHatch?: boolean
  showCampfire?: boolean
  className?: string
  animated?: boolean
}

/**
 * Huevo pixel art en SVG diferenciado por especie, con opción de mostrar la fogata debajo.
 */
export function Egg({
  species,
  warming = false,
  readyToHatch = false,
  showCampfire = true,
  className = '',
  animated = true,
}: EggProps) {
  const sprite = getEggSprite(species)
  const speciesName = getSpecies(species).name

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

  const eggSvg = (
    <svg
      viewBox={`0 0 ${sprite.width} ${sprite.height}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={statusLabel}
      className={
        showCampfire ? 'relative z-10 h-32 w-32' : className || 'h-32 w-32'
      }
    >
      <g className={eggAnimation}>
        <PixelSvgPaths sprite={sprite} />
      </g>
      {readyToHatch && (
        <g
          aria-hidden="true"
          className={animated ? 'animate-pixel-twinkle' : undefined}
        >
          <path
            fill="#ffd028"
            d="M 27 5 h 1 v 1 h -1 Z M 26 6 h 1 v 1 h -1 Z M 28 6 h 1 v 1 h -1 Z M 27 7 h 1 v 1 h -1 Z"
          />
          <path
            fill="#ffd028"
            d="M 4 8 h 1 v 1 h -1 Z M 3 9 h 1 v 1 h -1 Z M 5 9 h 1 v 1 h -1 Z M 4 10 h 1 v 1 h -1 Z"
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
      <div className="-mt-6">
        <Campfire lit={warming} animated={animated} className="h-20 w-32" />
      </div>
    </div>
  )
}
