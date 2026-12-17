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
import {
  CHARMANDER_FLAME_REGION,
  POSE_ANIMATION_CLASS,
  getMoodLabelEs,
} from './metadata.ts'
import { MoodAccents } from './MoodAccents.tsx'

export interface CreatureProps {
  species: SpeciesId
  stage?: Stage
  mood: Mood
  timeOfDay?: TimeOfDay
  className?: string
  animated?: boolean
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
 * con animaciones CSS adaptadas a su estado de ánimo y brillo nocturno en la llama de Charmander.
 */
export function Creature({
  species,
  stage = 1,
  mood,
  timeOfDay = 'day',
  className = 'w-40 h-40',
  animated = true,
}: CreatureProps) {
  const stageName = getSpeciesStage(species, stage).name
  const pose = getCreaturePose(mood)
  const asset = getCreatureAsset(species, stage, pose)
  const bodyAnimation = animated ? POSE_ANIMATION_CLASS[pose] : ''
  const isNight = timeOfDay === 'night'
  const flameRegion =
    species === 'charmander' && isNight ? CHARMANDER_FLAME_REGION[pose] : null

  return (
    <div
      data-pose={pose}
      className={`relative inline-flex select-none items-center justify-center ${className}`.trim()}
    >
      <GroundShadow species={species} pose={pose} />
      <div className={`relative h-full w-full ${bodyAnimation}`.trim()}>
        <img
          src={asset}
          alt={`${stageName} ${getMoodLabelEs(mood)}`}
          draggable={false}
          decoding="async"
          className={`h-full w-full object-contain ${
            isNight ? 'brightness-[0.82] saturate-[0.92]' : ''
          }`.trim()}
        />

        {flameRegion !== null && (
          <>
            <div
              aria-hidden="true"
              data-testid="charmander-flame-glow"
              className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full mix-blend-screen blur-md ${
                animated ? 'animate-flame-glow' : ''
              }`.trim()}
              style={{
                left: `${flameRegion.cx}%`,
                top: `${flameRegion.cy}%`,
                width: `${flameRegion.rx * 3}%`,
                height: `${flameRegion.ry * 2.8}%`,
                background:
                  'radial-gradient(circle, rgba(255, 195, 70, 0.72) 0%, rgba(255, 120, 30, 0.35) 52%, transparent 74%)',
              }}
            />
            <img
              src={asset}
              alt=""
              aria-hidden="true"
              draggable={false}
              decoding="async"
              className="pointer-events-none absolute inset-0 h-full w-full object-contain brightness-125 saturate-125 drop-shadow-[0_0_8px_rgba(255,145,30,0.9)]"
              style={{
                clipPath: `ellipse(${flameRegion.rx}% ${flameRegion.ry}% at ${flameRegion.cx}% ${flameRegion.cy}%)`,
              }}
            />
          </>
        )}
      </div>
      <MoodAccents species={species} mood={mood} animated={animated} />
    </div>
  )
}
