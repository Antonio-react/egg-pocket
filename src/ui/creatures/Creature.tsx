import { getSpeciesStage } from '../../game/data/species.ts'
import type { Mood, SpeciesId, Stage } from '../../game/types.ts'
import { BulbasaurSvg } from './anime/BulbasaurSvg.tsx'
import { CharmanderSvg } from './anime/CharmanderSvg.tsx'
import { MoodAccentsSvg } from './anime/MoodAccentsSvg.tsx'
import { SquirtleSvg } from './anime/SquirtleSvg.tsx'
import {
  MOOD_ANIMATION_CLASS,
  MOOD_LABEL_ES,
  resolveAvailableStage,
} from './metadata.ts'

export interface CreatureProps {
  species: SpeciesId
  stage?: Stage
  mood: Mood
  className?: string
  animated?: boolean
}

function renderSpeciesArtwork(species: SpeciesId, stage: Stage, mood: Mood) {
  const availableStage = resolveAvailableStage(stage)
  if (availableStage === 1) {
    if (species === 'bulbasaur') {
      return <BulbasaurSvg mood={mood} />
    }
    if (species === 'charmander') {
      return <CharmanderSvg mood={mood} />
    }
    return <SquirtleSvg mood={mood} />
  }
  return <BulbasaurSvg mood={mood} />
}

/**
 * Muestra una criatura en SVG vectorial estilo anime (`viewBox="0 0 128 128"`)
 * con expresión y animación adaptadas a su estado de ánimo.
 */
export function Creature({
  species,
  stage = 1,
  mood,
  className = 'w-40 h-40',
  animated = true,
}: CreatureProps) {
  const stageName = getSpeciesStage(species, stage).name
  const bodyAnimation = animated ? MOOD_ANIMATION_CLASS[mood] : undefined

  return (
    <svg
      viewBox="0 0 128 128"
      role="img"
      aria-label={`${stageName} ${MOOD_LABEL_ES[mood]}`}
      className={className}
    >
      <g className={bodyAnimation}>
        {renderSpeciesArtwork(species, stage, mood)}
      </g>
      <MoodAccentsSvg mood={mood} animated={animated} />
    </svg>
  )
}
