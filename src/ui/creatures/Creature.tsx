import { useEffect } from 'react'
import { getSpeciesStage } from '../../game/data/species.ts'
import type { Mood, SpeciesId, Stage } from '../../game/types.ts'
import { getCreatureAsset, getSpeciesMoodAssets } from './assets.ts'
import { MOOD_ANIMATION_CLASS, MOOD_LABEL_ES } from './metadata.ts'
import { MoodAccents } from './MoodAccents.tsx'

export interface CreatureProps {
  species: SpeciesId
  stage?: Stage
  mood: Mood
  className?: string
  animated?: boolean
}

/**
 * Muestra una criatura en estilo anime mediante sprite WebP transparente
 * con precarga por especie y animaciones CSS adaptadas a su estado de ánimo.
 */
export function Creature({
  species,
  stage = 1,
  mood,
  className = 'w-40 h-40',
  animated = true,
}: CreatureProps) {
  const stageName = getSpeciesStage(species, stage).name
  const asset = getCreatureAsset(species, stage, mood)
  const bodyAnimation = animated ? MOOD_ANIMATION_CLASS[mood] : ''

  useEffect(() => {
    if (typeof Image === 'undefined') {
      return
    }
    for (const url of getSpeciesMoodAssets(species, stage)) {
      const preloader = new Image()
      preloader.src = url
    }
  }, [species, stage])

  return (
    <div
      className={`relative inline-flex select-none items-center justify-center ${className}`.trim()}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[6%] h-[10%] w-[64%] rounded-full bg-slate-900/15 blur-[2px]"
      />
      <img
        src={asset}
        alt={`${stageName} ${MOOD_LABEL_ES[mood]}`}
        draggable={false}
        decoding="async"
        className={`relative h-full w-full object-contain ${bodyAnimation}`.trim()}
      />
      <MoodAccents mood={mood} animated={animated} />
    </div>
  )
}
