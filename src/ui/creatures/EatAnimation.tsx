import { type CSSProperties, useEffect, useRef, useState } from 'react'
import type { SpeciesId, Stage, TimeOfDay } from '../../game/types.ts'
import { getBerryAssets, getEatPoseAssets } from './assets.ts'
import { Creature } from './Creature.tsx'
import { EggshellBits } from './EggshellBits.tsx'
import {
  EAT_MESSAGE_DONE,
  getEatDisplayMood,
  getEatStartMessage,
  TYPE_SPARK_COLORS,
} from './metadata.ts'

export type EatPhase = 'appear' | 'bite' | 'chew' | 'sparkle'

/** Duración total de la animación de comer (sin saltar). */
export const EAT_ANIMATION_MS = 3800

const BITE_AT_MS = 550
const CHEW_AT_MS = 1200
const SPARKLE_AT_MS = 2100

/** Con «reducir movimiento»: aplica enseguida y muestra pose contenta con chispas fijas. */
const REDUCED_EAT_ANIMATION_MS = 1400
const REDUCED_APPLY_AT_MS = 200

const CRUMB_COLORS: Readonly<Record<SpeciesId, string>> = {
  bulbasaur: '#f9a8d4',
  charmander: '#fb923c',
  squirtle: '#60a5fa',
}

interface EatSparkSpec {
  readonly x: number
  readonly y: number
  readonly size: number
  readonly delay: number
  readonly colorIndex: 0 | 1 | 2
}

const SPARKS: readonly EatSparkSpec[] = [
  { x: 14, y: 66, size: 12, delay: 0, colorIndex: 0 },
  { x: 28, y: 80, size: 10, delay: 0.12, colorIndex: 1 },
  { x: 48, y: 84, size: 11, delay: 0.06, colorIndex: 2 },
  { x: 70, y: 78, size: 12, delay: 0.18, colorIndex: 0 },
  { x: 86, y: 62, size: 11, delay: 0.1, colorIndex: 1 },
  { x: 18, y: 34, size: 10, delay: 0.24, colorIndex: 2 },
  { x: 84, y: 28, size: 13, delay: 0.2, colorIndex: 0 },
  { x: 50, y: 14, size: 14, delay: 0.14, colorIndex: 1 },
  { x: 34, y: 22, size: 9, delay: 0.3, colorIndex: 2 },
  { x: 68, y: 18, size: 10, delay: 0.26, colorIndex: 0 },
]

const STREAKS: ReadonlyArray<{ x: number; height: number; delay: number }> = [
  { x: 22, height: 34, delay: 0.08 },
  { x: 38, height: 42, delay: 0.22 },
  { x: 62, height: 38, delay: 0.16 },
  { x: 78, height: 32, delay: 0.28 },
]

const CRUMBS: ReadonlyArray<{
  x: number
  y: number
  dx: number
  dy: number
  delay: number
}> = [
  { x: 22, y: 76, dx: -14, dy: -16, delay: 0 },
  { x: 28, y: 74, dx: 12, dy: -20, delay: 0.08 },
  { x: 25, y: 78, dx: -8, dy: 8, delay: 0.14 },
  { x: 30, y: 76, dx: 14, dy: 6, delay: 0.2 },
]

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export interface EatAnimationProps {
  species: SpeciesId
  stage?: Stage
  name: string
  timeOfDay?: TimeOfDay
  eggshell?: boolean
  className?: string
  /** Se llama una sola vez al llegar a la celebración final (saciedad +30). */
  onApply: () => void
  /** Se llama al terminar la animación completa. */
  onComplete: () => void
  onMessageChange?: (message: string) => void
}

/**
 * Animación de «Comer» en estilo anime (sin fondo y sin botón de saltar):
 * - Bulbasaur se inclina hacia la baya Meloc en el suelo, la muerde y mastica.
 * - Charmander (Caoca) y Squirtle (Aranja) la cogen con las manos, muerden y mastican.
 * - Termina con la criatura contenta y chispas/destellos del color de su tipo.
 */
export function EatAnimation({
  species,
  stage = 1,
  name,
  timeOfDay = 'day',
  eggshell = false,
  className = 'h-40 w-40',
  onApply,
  onComplete,
  onMessageChange,
}: EatAnimationProps) {
  const [phase, setPhase] = useState<EatPhase>('appear')
  const appliedRef = useRef(false)
  const completedRef = useRef(false)
  const onApplyRef = useRef(onApply)
  const onCompleteRef = useRef(onComplete)
  const onMessageChangeRef = useRef(onMessageChange)

  useEffect(() => {
    onApplyRef.current = onApply
    onCompleteRef.current = onComplete
    onMessageChangeRef.current = onMessageChange
  }, [onApply, onComplete, onMessageChange])

  useEffect(() => {
    onMessageChangeRef.current?.(getEatStartMessage(name, species))

    const applyOnce = () => {
      if (!appliedRef.current) {
        appliedRef.current = true
        onApplyRef.current()
      }
    }

    const completeOnce = () => {
      if (!completedRef.current) {
        completedRef.current = true
        onCompleteRef.current()
      }
    }

    if (prefersReducedMotion()) {
      const applyId = window.setTimeout(() => {
        setPhase('sparkle')
        applyOnce()
        onMessageChangeRef.current?.(EAT_MESSAGE_DONE)
      }, REDUCED_APPLY_AT_MS)
      const doneId = window.setTimeout(completeOnce, REDUCED_EAT_ANIMATION_MS)
      return () => {
        window.clearTimeout(applyId)
        window.clearTimeout(doneId)
      }
    }

    const ids = [
      window.setTimeout(() => setPhase('bite'), BITE_AT_MS),
      window.setTimeout(() => setPhase('chew'), CHEW_AT_MS),
      window.setTimeout(() => {
        setPhase('sparkle')
        applyOnce()
        onMessageChangeRef.current?.(EAT_MESSAGE_DONE)
      }, SPARKLE_AT_MS),
      window.setTimeout(completeOnce, EAT_ANIMATION_MS),
    ]
    return () => ids.forEach(window.clearTimeout)
  }, [name, species])

  const isNight = timeOfDay === 'night'
  const nightFilterClass = isNight ? 'brightness-[0.82] saturate-[0.92]' : ''
  const berries = getBerryAssets(species)
  const eatPoses = getEatPoseAssets(species)
  const sparkColors = TYPE_SPARK_COLORS[species]
  const isBulbasaur = species === 'bulbasaur'

  // Bulbasaur deja la baya Meloc en el suelo durante toda la secuencia;
  // Charmander y Squirtle la enseñan entera en `appear` y después la sostienen en las manos.
  const showGroundBerry = isBulbasaur || phase === 'appear'
  const groundBerrySrc =
    isBulbasaur && (phase === 'chew' || phase === 'sparkle') && berries.bitten
      ? berries.bitten
      : berries.whole

  const poseSrc = phase === 'bite' ? eatPoses.bite : eatPoses.chew
  const poseAnimClass =
    phase === 'bite'
      ? isBulbasaur
        ? 'animate-eat-bite-dip'
        : 'animate-eat-bite-hand'
      : 'animate-eat-chew'

  const crumbOriginShift = isBulbasaur ? 0 : 12

  return (
    <div
      data-interaction="eat"
      data-phase={phase}
      className={`relative inline-flex select-none items-center justify-center ${className}`.trim()}
    >
      {/* Sombra y restos de cáscara en su misma posición que en Creature */}
      {phase === 'bite' || phase === 'chew' ? (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[6%] h-[10%] w-[64%] rounded-full bg-slate-900/15 blur-[2px]"
          />
          {eggshell ? (
            <EggshellBits species={species} timeOfDay={timeOfDay} />
          ) : null}
          <div className={`relative h-full w-full ${poseAnimClass}`}>
            <img
              src={poseSrc}
              alt=""
              draggable={false}
              decoding="async"
              className={`h-full w-full object-contain ${nightFilterClass}`.trim()}
            />
          </div>
        </>
      ) : (
        <Creature
          species={species}
          stage={stage}
          mood={getEatDisplayMood(phase)}
          timeOfDay={timeOfDay}
          eggshell={eggshell}
          className="h-full w-full"
        />
      )}

      {/* Baya en el suelo */}
      {showGroundBerry ? (
        <img
          src={groundBerrySrc}
          alt=""
          aria-hidden="true"
          data-layer="eat-berry"
          draggable={false}
          decoding="async"
          className={`pointer-events-none absolute z-20 object-contain drop-shadow-[0_2px_2px_rgba(25,30,50,0.3)] ${
            isBulbasaur
              ? 'bottom-[3%] -left-[10%] h-[28%] w-[28%]'
              : 'bottom-[4%] left-[4%] h-[26%] w-[26%]'
          } ${phase === 'appear' ? 'animate-eat-berry-pop' : ''} ${nightFilterClass}`.trim()}
        />
      ) : null}

      {/* Miguitas al morder */}
      {phase === 'bite' ? (
        <div
          aria-hidden="true"
          data-accent="eat-crumbs"
          className="pointer-events-none absolute inset-0 z-20 overflow-visible"
        >
          {CRUMBS.map((crumb, index) => (
            <span
              key={index}
              className="animate-eat-crumb absolute h-2 w-2 rounded-full"
              style={
                {
                  left: `${crumb.x + crumbOriginShift}%`,
                  top: `${crumb.y - (isBulbasaur ? 0 : 28)}%`,
                  backgroundColor: CRUMB_COLORS[species],
                  '--crumb-dx': `${crumb.dx}px`,
                  '--crumb-dy': `${crumb.dy}px`,
                  animationDelay: `${crumb.delay}s`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      ) : null}

      {/* Chispas y rayos de luz ascendentes del color de su tipo al terminar */}
      {phase === 'sparkle' ? (
        <svg
          viewBox="0 0 100 100"
          aria-hidden="true"
          data-accent="eat-sparkles"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
        >
          {STREAKS.map((streak, index) => (
            <line
              key={`s-${index}`}
              x1={streak.x}
              y1={84}
              x2={streak.x}
              y2={84 - streak.height}
              stroke={sparkColors[index % 2 === 0 ? 1 : 2]}
              strokeWidth="2.2"
              strokeLinecap="round"
              className="animate-eat-streak"
              style={{ animationDelay: `${streak.delay}s` }}
            />
          ))}
          {SPARKS.map((spark, index) => (
            <path
              key={index}
              d={`M ${spark.x} ${spark.y - spark.size / 2} Q ${spark.x + 1.4} ${spark.y - 1.4} ${spark.x + spark.size / 2} ${spark.y} Q ${spark.x + 1.4} ${spark.y + 1.4} ${spark.x} ${spark.y + spark.size / 2} Q ${spark.x - 1.4} ${spark.y + 1.4} ${spark.x - spark.size / 2} ${spark.y} Q ${spark.x - 1.4} ${spark.y - 1.4} ${spark.x} ${spark.y - spark.size / 2} Z`}
              fill={sparkColors[spark.colorIndex]}
              stroke="#ffffff"
              strokeWidth="0.8"
              className="animate-eat-spark"
              style={{ animationDelay: `${spark.delay}s` }}
            />
          ))}
        </svg>
      ) : null}
    </div>
  )
}
