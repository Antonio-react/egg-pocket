import { getSpeciesStage } from '../../game/data/species.ts'
import type { Mood, SpeciesId, Stage } from '../../game/types.ts'
import { PixelSvgPaths } from './PixelSvgPaths.tsx'
import { getCreatureSprite } from './sprites/index.ts'

export interface CreatureProps {
  species: SpeciesId
  stage?: Stage
  mood: Mood
  className?: string
  animated?: boolean
}

const MOOD_ANIMATION_CLASS: Readonly<Record<Mood, string>> = {
  happy: 'animate-creature-bounce',
  normal: 'animate-creature-breathe',
  sad: 'animate-creature-droop',
  dirty: 'animate-creature-shiver',
  sleeping: 'animate-creature-sleep',
}

const MOOD_LABEL_ES: Readonly<Record<Mood, string>> = {
  happy: 'contento',
  normal: 'tranquilo',
  sad: 'triste',
  dirty: 'sucio',
  sleeping: 'dormido',
}

function MoodAccents({ mood, animated }: { mood: Mood; animated: boolean }) {
  if (mood === 'happy') {
    const twinkleClass = animated ? 'animate-pixel-twinkle' : undefined
    return (
      <g aria-hidden="true">
        {/* Destello pixel art superior derecho */}
        <path
          className={twinkleClass}
          fill="#ffd028"
          d="M 27 4 h 1 v 1 h -1 Z M 26 5 h 1 v 1 h -1 Z M 28 5 h 1 v 1 h -1 Z M 27 6 h 1 v 1 h -1 Z"
        />
        {/* Segundo destello pequeño */}
        <path
          className={twinkleClass}
          fill="#ff9098"
          d="M 3 7 h 1 v 1 h -1 Z M 2 8 h 1 v 1 h -1 Z M 4 8 h 1 v 1 h -1 Z M 3 9 h 1 v 1 h -1 Z"
        />
      </g>
    )
  }

  if (mood === 'sleeping') {
    const zzzClass = animated ? 'animate-pixel-zzz' : undefined
    return (
      <g aria-hidden="true">
        {/* Z pequeña y Z grande en pixel art */}
        <path
          className={zzzClass}
          fill="#5b6ee1"
          d="M 21 5 h 3 v 1 h -3 Z M 23 6 h 1 v 1 h -1 Z M 22 7 h 1 v 1 h -1 Z M 21 8 h 3 v 1 h -3 Z"
        />
        <path
          className={zzzClass}
          fill="#8296f8"
          d="M 26 2 h 4 v 1 h -4 Z M 28 3 h 1 v 1 h -1 Z M 27 4 h 1 v 1 h -1 Z M 26 5 h 4 v 1 h -4 Z"
        />
      </g>
    )
  }

  if (mood === 'dirty') {
    const floatClass = animated ? 'animate-pixel-float' : undefined
    return (
      <g aria-hidden="true" className={floatClass}>
        {/* Ondas de suciedad / mal olor en pixel art */}
        <path
          fill="#7a5230"
          d="M 25 6 h 1 v 2 h -1 Z M 26 4 h 1 v 2 h -1 Z M 28 5 h 1 v 2 h -1 Z M 29 3 h 1 v 2 h -1 Z"
        />
      </g>
    )
  }

  if (mood === 'sad') {
    const dripClass = animated ? 'animate-pixel-drip' : undefined
    return (
      <g aria-hidden="true">
        {/* Pequeña gota azul de tristeza junto al rostro */}
        <path
          className={dripClass}
          fill="#58c8f8"
          d="M 2 14 h 1 v 2 h -1 Z M 1 15 h 1 v 1 h -1 Z"
        />
      </g>
    )
  }

  return null
}

/**
 * Muestra una criatura en SVG pixel art (cuadrícula 32×32) con expresión y animación según su ánimo.
 */
export function Creature({
  species,
  stage = 1,
  mood,
  className = 'w-40 h-40',
  animated = true,
}: CreatureProps) {
  const sprite = getCreatureSprite(species, stage, mood)
  const stageName = getSpeciesStage(species, stage).name
  const bodyAnimation = animated ? MOOD_ANIMATION_CLASS[mood] : ''

  return (
    <svg
      viewBox={`0 0 ${sprite.width} ${sprite.height}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`${stageName} ${MOOD_LABEL_ES[mood]}`}
      className={className}
    >
      <g className={bodyAnimation}>
        <PixelSvgPaths sprite={sprite} />
      </g>
      <MoodAccents mood={mood} animated={animated} />
    </svg>
  )
}
