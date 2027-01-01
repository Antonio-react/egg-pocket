import type { SpeciesId, Stage, TimeOfDay } from '../../game/types.ts'
import { TEAR_ASSETS } from './assets.ts'
import { getCreatureTearsPosition } from './metadata.ts'

export interface SadTearsProps {
  species: SpeciesId
  stage: Stage
  timeOfDay?: TimeOfDay
}

const EYES = ['left', 'right'] as const

/**
 * Lágrimas de las evoluciones por capas. Son las mismas del bebé: dos dibujos, uno
 * por ojo, que se colocan en su sitio con `CREATURE_TEARS_POSITION`.
 */
export function SadTears({ species, stage, timeOfDay = 'day' }: SadTearsProps) {
  const tears = getCreatureTearsPosition(species, stage)
  if (tears === null) {
    return null
  }

  const nightFilterClass =
    timeOfDay === 'night' ? 'brightness-[0.82] saturate-[0.92]' : ''

  return (
    <div
      aria-hidden="true"
      data-layer="creature-tears"
      className={`pointer-events-none absolute inset-0 ${nightFilterClass}`.trim()}
    >
      {EYES.map((eye) => {
        const { left, top, width, clipPath } = tears[eye]
        return (
          <img
            key={eye}
            src={TEAR_ASSETS[eye]}
            alt=""
            draggable={false}
            decoding="async"
            className="absolute h-auto max-w-none"
            style={{
              left: `${left}%`,
              top: `${top}%`,
              width: `${width}%`,
              clipPath,
            }}
          />
        )
      })}
    </div>
  )
}
