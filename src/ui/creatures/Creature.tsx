import { getSpeciesStage } from '../../game/data/species.ts'
import { getCreaturePose } from '../../game/needs.ts'
import type {
  CreaturePose,
  Mood,
  SpeciesId,
  Stage,
  TimeOfDay,
} from '../../game/types.ts'
import { getCreatureAsset } from './assets.ts'
import { CharmanderSprite, FlameGroundLight } from './CharmanderSprite.tsx'
import { EggshellBits } from './EggshellBits.tsx'
import { POSE_ANIMATION_CLASS, getMoodLabelEs } from './metadata.ts'
import { MoodAccents } from './MoodAccents.tsx'

export interface CreatureProps {
  species: SpeciesId
  stage?: Stage
  mood: Mood
  timeOfDay?: TimeOfDay
  className?: string
  animated?: boolean
  /** Recién nacida y sin limpiar todavía: los trozos de su cáscara siguen en el suelo. */
  eggshell?: boolean
}

function isCurledSleepingPose(pose: CreaturePose): boolean {
  return (
    pose === 'sleeping' ||
    pose === 'sleeping-dirty' ||
    pose === 'peeking' ||
    pose === 'peeking-dirty'
  )
}

function GroundShadow({
  species,
  pose,
}: {
  species: SpeciesId
  pose: CreaturePose
}) {
  if (species === 'charmander' && isCurledSleepingPose(pose)) {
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
 * con animaciones CSS adaptadas a su estado de ánimo y la llama de Charmander en movimiento.
 */
export function Creature({
  species,
  stage = 1,
  mood,
  timeOfDay = 'day',
  className = 'w-40 h-40',
  animated = true,
  eggshell = false,
}: CreatureProps) {
  const stageName = getSpeciesStage(species, stage).name
  const pose = getCreaturePose(mood)
  const asset = getCreatureAsset(species, stage, pose)
  const bodyAnimation = animated ? POSE_ANIMATION_CLASS[pose] : ''
  const isNight = timeOfDay === 'night'
  const alt = `${stageName} ${getMoodLabelEs(mood)}`

  return (
    <div
      data-pose={pose}
      className={`relative inline-flex select-none items-center justify-center ${className}`.trim()}
    >
      <GroundShadow species={species} pose={pose} />
      {species === 'charmander' && isNight && (
        <FlameGroundLight pose={pose} animated={animated} />
      )}
      {eggshell && <EggshellBits species={species} timeOfDay={timeOfDay} />}
      <div className={`relative h-full w-full ${bodyAnimation}`.trim()}>
        {species === 'charmander' ? (
          <CharmanderSprite
            src={asset}
            alt={alt}
            pose={pose}
            isNight={isNight}
            animated={animated}
          />
        ) : (
          <img
            src={asset}
            alt={alt}
            draggable={false}
            decoding="async"
            className={`h-full w-full object-contain ${
              isNight ? 'brightness-[0.82] saturate-[0.92]' : ''
            }`.trim()}
          />
        )}
      </div>
      <MoodAccents species={species} mood={mood} animated={animated} />
    </div>
  )
}
