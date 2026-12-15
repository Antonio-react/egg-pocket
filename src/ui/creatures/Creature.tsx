import { getSpeciesStage } from '../../game/data/species.ts'
import type { Mood, SpeciesId, Stage } from '../../game/types.ts'
import { getCreatureAsset } from './assets.ts'
import { MOOD_ANIMATION_CLASS, MOOD_LABEL_ES } from './metadata.ts'
import { MoodAccents } from './MoodAccents.tsx'

export interface CreatureProps {
  species: SpeciesId
  stage?: Stage
  mood: Mood
  className?: string
  animated?: boolean
}

function GroundShadow({ species, mood }: { species: SpeciesId; mood: Mood }) {
  if (species === 'charmander' && mood === 'sleeping') {
    return (
      <>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[74%] left-[8%] h-[10.5%] w-[80%] rounded-full bg-slate-900/19 blur-[2px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[89%] left-[40%] h-[5.5%] w-[50%] rounded-full bg-slate-900/15 blur-[2px]"
        />
      </>
    )
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute bottom-[6%] h-[10%] w-[64%] rounded-full bg-slate-900/15 blur-[2px]"
    />
  )
}

/**
 * Muestra una criatura en estilo anime mediante sprite WebP transparente
 * con animaciones CSS adaptadas a su estado de ánimo.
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

  return (
    <div
      className={`relative inline-flex select-none items-center justify-center ${className}`.trim()}
    >
      <GroundShadow species={species} mood={mood} />
      <img
        src={asset}
        alt={`${stageName} ${MOOD_LABEL_ES[mood]}`}
        draggable={false}
        decoding="async"
        className={`relative h-full w-full object-contain ${bodyAnimation}`.trim()}
      />
      <MoodAccents species={species} mood={mood} animated={animated} />
    </div>
  )
}
