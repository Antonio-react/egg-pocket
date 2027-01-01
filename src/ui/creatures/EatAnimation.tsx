import { type CSSProperties, useEffect, useRef, useState } from 'react'
import type { Mood, SpeciesId, Stage, TimeOfDay } from '../../game/types.ts'
import {
  getBerryAssets,
  getEatCreatureLayers,
  getEatPoseAssets,
} from './assets.ts'
import {
  BulbasaurVine,
  VINE_GROW_MS,
  VINE_LIFT_MS,
  type VineStage,
} from './BulbasaurVines.tsx'
import { CharmanderSprite, FlameGroundLight } from './CharmanderSprite.tsx'
import { Creature } from './Creature.tsx'
import { EggshellBits } from './EggshellBits.tsx'
import {
  type CharmanderEatPoseKey,
  EAT_MESSAGE_DONE,
  type EatPhase,
  getBulbasaurEatVines,
  getCharmanderEatFlame,
  getEatCrumbs,
  getEatDisplayMood,
  getEatStartMessage,
  getHandEatBerry,
  getLayeredHeldBerrySrc,
  TYPE_SPARK_COLORS,
} from './metadata.ts'
import { SmoothSwap } from './SmoothSwap.tsx'

/** Duración total de la animación de comer para Charmander y Squirtle. */
export const EAT_ANIMATION_MS = 4850

/** Duración total de la animación de comer para Bulbasaur (3 bocados con látigos cepa). */
export const EAT_BULBASAUR_MS = 5500

// Tiempos para Charmander y Squirtle (2 bocados hasta acabarse la baya).
const HAND_BITE1_MS = 850
const HAND_CHEW1_MS = 1400
const HAND_BITE2_MS = 2050
const HAND_CHEW2_MS = 2600
const HAND_SPARKLE_MS = 3250

// Tiempos para Bulbasaur (baya sube -> látigos la cogen y la suben -> 3 bocados -> replegar).
const BULBA_GRAB_MS = 500
const BULBA_LIFT_MS = BULBA_GRAB_MS + VINE_GROW_MS
const BULBA_BITE1_MS = BULBA_LIFT_MS + VINE_LIFT_MS
const BULBA_CHEW1_MS = 1650
const BULBA_BITE2_MS = 2150
const BULBA_CHEW2_MS = 2600
const BULBA_BITE3_MS = 3100
const BULBA_RETRACT_MS = 3500
const BULBA_SPARKLE_MS = 4000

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

/** En qué momento está cada látigo en cada fase (sin látigos: `null`). */
function getVineStage(phase: EatPhase): VineStage | null {
  switch (phase) {
    case 'grab':
      return 'grow'
    case 'lift':
      return 'lift'
    case 'bite1':
    case 'chew1':
    case 'bite2':
    case 'chew2':
    case 'bite3':
      return 'hold'
    case 'retract':
      return 'retract'
    default:
      return null
  }
}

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
  mood?: Mood
  timeOfDay?: TimeOfDay
  eggshell?: boolean
  animated?: boolean
  className?: string
  /** Se llama una sola vez al llegar a la celebración final (saciedad +30). */
  onApply: () => void
  /** Se llama al terminar la animación completa. */
  onComplete: () => void
  onMessageChange?: (message: string) => void
}

/**
 * Animación de «Comer» en estilo anime (sin fondo y sin botón de saltar):
 * - La baya sube desde el botón «Comer» hasta la criatura.
 * - Bulbasaur saca dos látigos cepa desde la base del bulbo y se lleva la Meloc
 *   en tres bocados hasta terminarla.
 * - Charmander (Caoca) y Squirtle (Aranja) la comen con las manos en dos bocados.
 * - Si estaba sucia, sigue viéndose sucia hasta el final (incluida la sonrisa).
 * - En Charmander, la llama de la cola se mantiene encendida y animada también de noche.
 */
export function EatAnimation({
  species,
  stage = 1,
  name,
  mood,
  timeOfDay = 'day',
  eggshell = false,
  animated = true,
  className = 'h-40 w-40',
  onApply,
  onComplete,
  onMessageChange,
}: EatAnimationProps) {
  const [phase, setPhase] = useState<EatPhase>('appear')
  const [initialDirty] = useState(() => Boolean(mood?.dirty))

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

    if (species === 'bulbasaur') {
      // Solo se cambia de fase unas pocas veces: el movimiento de los látigos y de
      // la baya lo hacen CSS y SVG por su cuenta (ver BulbasaurVine).
      const ids = [
        window.setTimeout(() => setPhase('grab'), BULBA_GRAB_MS),
        window.setTimeout(() => setPhase('lift'), BULBA_LIFT_MS),
        window.setTimeout(() => setPhase('bite1'), BULBA_BITE1_MS),
        window.setTimeout(() => setPhase('chew1'), BULBA_CHEW1_MS),
        window.setTimeout(() => setPhase('bite2'), BULBA_BITE2_MS),
        window.setTimeout(() => setPhase('chew2'), BULBA_CHEW2_MS),
        window.setTimeout(() => setPhase('bite3'), BULBA_BITE3_MS),
        window.setTimeout(() => setPhase('retract'), BULBA_RETRACT_MS),
        window.setTimeout(() => {
          setPhase('sparkle')
          applyOnce()
          onMessageChangeRef.current?.(EAT_MESSAGE_DONE)
        }, BULBA_SPARKLE_MS),
        window.setTimeout(completeOnce, EAT_BULBASAUR_MS),
      ]

      return () => ids.forEach(window.clearTimeout)
    }

    const ids = [
      window.setTimeout(() => setPhase('bite1'), HAND_BITE1_MS),
      window.setTimeout(() => setPhase('chew1'), HAND_CHEW1_MS),
      window.setTimeout(() => setPhase('bite2'), HAND_BITE2_MS),
      window.setTimeout(() => setPhase('chew2'), HAND_CHEW2_MS),
      window.setTimeout(() => {
        setPhase('sparkle')
        applyOnce()
        onMessageChangeRef.current?.(EAT_MESSAGE_DONE)
      }, HAND_SPARKLE_MS),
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
  const isCharmander = species === 'charmander'
  const isBiting = phase === 'bite1' || phase === 'bite2' || phase === 'bite3'
  const vines = getBulbasaurEatVines(stage)

  // Bulbasaur/Ivysaur usan sus dibujos de comer al sacar los látigos: los puntos de
  // nacimiento están medidos sobre ellos.
  const useCreatureComponent =
    phase === 'appear' || (phase === 'sparkle' && !initialDirty)

  const holdingBerry =
    !isBulbasaur &&
    (phase === 'bite1' || phase === 'chew1' || phase === 'bite2')
  const handBerry = isBulbasaur ? null : getHandEatBerry(species, stage)
  const layeredPose: 'bite' | 'chew' | 'happy' =
    phase === 'sparkle'
      ? 'happy'
      : phase === 'chew1' || phase === 'chew2' || phase === 'retract'
        ? 'chew'
        : 'bite'
  const eatLayers = useCreatureComponent
    ? null
    : getEatCreatureLayers(
        species,
        stage,
        layeredPose,
        initialDirty,
        holdingBerry,
      )

  // Resuelve la clave de pose y su sprite (limpio o sucio) cuando no se usa `<Creature />`.
  let eatPoseKey: CharmanderEatPoseKey = initialDirty ? 'biteDirty' : 'bite'
  let eatPoseSrc = initialDirty ? eatPoses.biteDirty : eatPoses.bite
  let poseAnimClass = 'animate-eat-bite-hand'

  if (phase === 'sparkle' && initialDirty) {
    eatPoseKey = 'happyDirty'
    eatPoseSrc = eatPoses.happyDirty
    poseAnimClass = animated ? 'animate-creature-bounce' : ''
  } else if (phase === 'chew1' || phase === 'retract') {
    eatPoseKey = initialDirty ? 'chewDirty' : 'chew'
    eatPoseSrc = initialDirty ? eatPoses.chewDirty : eatPoses.chew
    poseAnimClass = animated ? 'animate-eat-chew' : ''
  } else if (phase === 'bite2' && !isBulbasaur && eatPoses.bite2) {
    eatPoseKey = initialDirty ? 'bite2Dirty' : 'bite2'
    eatPoseSrc =
      initialDirty && eatPoses.bite2Dirty ? eatPoses.bite2Dirty : eatPoses.bite2
    poseAnimClass = animated ? 'animate-eat-bite-hand' : ''
  } else if (phase === 'chew2') {
    if (!isBulbasaur && eatPoses.chew2) {
      eatPoseKey = initialDirty ? 'chew2Dirty' : 'chew2'
      eatPoseSrc =
        initialDirty && eatPoses.chew2Dirty
          ? eatPoses.chew2Dirty
          : eatPoses.chew2
    } else {
      eatPoseKey = initialDirty ? 'chewDirty' : 'chew'
      eatPoseSrc = initialDirty ? eatPoses.chewDirty : eatPoses.chew
    }
    poseAnimClass = animated ? 'animate-eat-chew' : ''
  } else if (phase === 'grab' || phase === 'lift') {
    // Quieta mientras saca los látigos; así el primer bocado vuelve a botar.
    poseAnimClass = ''
  } else {
    poseAnimClass = animated ? 'animate-eat-bite-hand' : ''
  }

  // Baya de Bulbasaur (subiendo / agarrada por los látigos cepa y menguando en 3 bocados).
  const showBulbaBerry =
    isBulbasaur &&
    phase !== 'retract' &&
    phase !== 'sparkle' &&
    berries.whole !== undefined
  const bulbaBerrySrc =
    phase === 'chew1' || phase === 'bite2'
      ? (berries.bitten ?? berries.whole)
      : phase === 'chew2' || phase === 'bite3'
        ? (berries.last ?? berries.bitten ?? berries.whole)
        : berries.whole
  const vineStage = isBulbasaur ? getVineStage(phase) : null

  // Baya subiendo en Charmander y Squirtle durante `appear` hacia sus manos.
  const showHandRisingBerry = !isBulbasaur && phase === 'appear'
  const layeredHeldBerrySrc = getLayeredHeldBerrySrc(phase, berries)
  const showLayeredHeldBerry =
    !isBulbasaur &&
    holdingBerry &&
    eatLayers !== null &&
    handBerry !== null &&
    layeredHeldBerrySrc !== null

  // Capa de la baya de Bulbasaur: ocupa todo el recuadro para que los % de su
  // `translate` sean % del recuadro. La baya está dibujada en la boca y se lleva
  // al suelo con `--berry-dx`/`--berry-dy` hasta que los látigos la suben.
  const {
    berryGround,
    berryHold,
    berrySize,
    outlineWidth,
    fillWidth,
    hideBehindMaxY,
    nearHideBehindMaxY,
  } = vines
  const bulbaBerryLayerClass = !animated
    ? ''
    : phase === 'appear'
      ? 'animate-eat-berry-rise-bulba'
      : phase === 'lift'
        ? 'animate-eat-berry-lift-bulba'
        : ''
  const bulbaBerryLayer = showBulbaBerry ? (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 ${bulbaBerryLayerClass}`.trim()}
      style={
        {
          '--berry-dx': `${berryGround.x - berryHold.x}%`,
          '--berry-dy': `${berryGround.y - berryHold.y}%`,
          transform:
            animated && phase === 'grab'
              ? 'translate(var(--berry-dx), var(--berry-dy))'
              : undefined,
        } as CSSProperties
      }
    >
      <img
        src={bulbaBerrySrc}
        alt=""
        data-layer="eat-berry"
        draggable={false}
        decoding="async"
        className={`absolute object-contain drop-shadow-[0_2px_2px_rgba(25,30,50,0.3)] ${nightFilterClass}`.trim()}
        style={{
          left: `${berryHold.x - berrySize / 2}%`,
          top: `${berryHold.y - berrySize / 2}%`,
          width: `${berrySize}%`,
          height: `${berrySize}%`,
        }}
      />
    </div>
  ) : null

  return (
    <div
      data-interaction="eat"
      data-phase={phase}
      data-dirty={initialDirty ? 'true' : 'false'}
      data-eat-pose={useCreatureComponent ? undefined : eatPoseKey}
      className={`relative inline-flex select-none items-center justify-center ${className}`.trim()}
    >
      {/* Cuerpo de la criatura: `<Creature />` al aparecer la baya y al sonreír limpia; sprites propios en el resto */}
      <SmoothSwap
        swapKey={useCreatureComponent ? phase : 'eating'}
        layerClassName="absolute inset-0 flex items-center justify-center"
      >
        {useCreatureComponent ? (
          <Creature
            species={species}
            stage={stage}
            mood={getEatDisplayMood(
              phase === 'sparkle' ? 'sparkle' : 'appear',
              initialDirty,
            )}
            timeOfDay={timeOfDay}
            eggshell={eggshell}
            animated={animated}
            className="relative z-10 h-full w-full"
          />
        ) : (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-[6%] h-[10%] w-[64%] rounded-full bg-slate-900/15 blur-[2px]"
            />
            {isCharmander && isNight ? (
              <FlameGroundLight
                pose="normal"
                stage={stage}
                animated={animated}
              />
            ) : null}
            {eggshell ? (
              <EggshellBits species={species} timeOfDay={timeOfDay} />
            ) : null}
            <div
              className={`relative z-10 h-full w-full ${poseAnimClass}`.trim()}
            >
              {eatLayers ? (
                <>
                  {isCharmander ? (
                    <CharmanderSprite
                      src={eatLayers.body}
                      alt=""
                      pose="normal"
                      stage={stage}
                      flameCut={getCharmanderEatFlame(stage, eatPoseKey)}
                      isNight={isNight}
                      animated={animated}
                    />
                  ) : (
                    <img
                      src={eatLayers.body}
                      alt=""
                      draggable={false}
                      decoding="async"
                      className={`relative h-full w-full object-contain ${nightFilterClass}`.trim()}
                    />
                  )}
                  {eatLayers.face ? (
                    <img
                      src={eatLayers.face}
                      alt=""
                      aria-hidden="true"
                      data-layer="creature-face"
                      draggable={false}
                      decoding="async"
                      className={`pointer-events-none absolute inset-0 h-full w-full object-contain ${nightFilterClass}`.trim()}
                    />
                  ) : null}
                  {eatLayers.mud ? (
                    <img
                      src={eatLayers.mud}
                      alt=""
                      aria-hidden="true"
                      data-layer="creature-mud"
                      draggable={false}
                      decoding="async"
                      className={`pointer-events-none absolute inset-0 h-full w-full object-contain ${nightFilterClass}`.trim()}
                    />
                  ) : null}
                  {showLayeredHeldBerry && handBerry && layeredHeldBerrySrc ? (
                    <img
                      src={layeredHeldBerrySrc}
                      alt=""
                      aria-hidden="true"
                      data-layer="eat-berry"
                      draggable={false}
                      decoding="async"
                      className={`pointer-events-none absolute object-contain drop-shadow-[0_2px_2px_rgba(25,30,50,0.3)] ${nightFilterClass}`.trim()}
                      style={{
                        left: `${handBerry.center.x - handBerry.size / 2}%`,
                        top: `${handBerry.center.y - handBerry.size / 2}%`,
                        width: `${handBerry.size}%`,
                        height: `${handBerry.size}%`,
                        transform: `rotate(${handBerry.rotateDeg}deg)`,
                      }}
                    />
                  ) : null}
                  {showLayeredHeldBerry && eatLayers.hands ? (
                    <img
                      src={eatLayers.hands}
                      alt=""
                      aria-hidden="true"
                      data-layer="creature-hands"
                      draggable={false}
                      decoding="async"
                      className={`pointer-events-none absolute inset-0 h-full w-full object-contain ${nightFilterClass}`.trim()}
                    />
                  ) : null}
                </>
              ) : isCharmander ? (
                <CharmanderSprite
                  src={eatPoseSrc}
                  alt=""
                  pose="normal"
                  stage={stage}
                  flameCut={getCharmanderEatFlame(stage, eatPoseKey)}
                  isNight={isNight}
                  animated={animated}
                />
              ) : (
                <img
                  src={eatPoseSrc}
                  alt=""
                  draggable={false}
                  decoding="async"
                  className={`relative h-full w-full object-contain ${nightFilterClass}`.trim()}
                />
              )}
              {bulbaBerryLayer}
              {/* Látigos y baya van dentro de este bloque: si el dibujo bota o se
                aplasta, se mueven con él y no se despegan. Los dos látigos van
                encima de la baya, para sujetarla por abajo. */}
              {vineStage ? (
                <>
                  <BulbasaurVine
                    vine={vines.far}
                    stage={vineStage}
                    side="far"
                    timeOfDay={timeOfDay}
                    hideBehindSrc={eatLayers?.body ?? eatPoseSrc}
                    outlineWidth={outlineWidth}
                    fillWidth={fillWidth}
                    hideBehindMaxY={hideBehindMaxY}
                  />
                  <BulbasaurVine
                    vine={vines.near}
                    stage={vineStage}
                    side="near"
                    timeOfDay={timeOfDay}
                    hideBehindSrc={
                      nearHideBehindMaxY === undefined
                        ? undefined
                        : (eatLayers?.body ?? eatPoseSrc)
                    }
                    outlineWidth={outlineWidth}
                    fillWidth={fillWidth}
                    hideBehindMaxY={nearHideBehindMaxY}
                  />
                </>
              ) : null}
            </div>
          </>
        )}

        {/* Baya Meloc de Bulbasaur subiendo desde abajo, antes de sacar los látigos */}
        {useCreatureComponent && bulbaBerryLayer ? (
          <div className="pointer-events-none absolute inset-0 z-20">
            {bulbaBerryLayer}
          </div>
        ) : null}

        {/* Baya subiendo desde el botón «Comer» hasta las manos de Charmander / Squirtle */}
        {showHandRisingBerry ? (
          <img
            src={berries.whole}
            alt=""
            aria-hidden="true"
            data-layer="eat-berry"
            draggable={false}
            decoding="async"
            className={`pointer-events-none absolute z-20 object-contain drop-shadow-[0_2px_2px_rgba(25,30,50,0.3)] ${
              handBerry
                ? ''
                : `h-[26%] w-[26%] ${
                    isCharmander
                      ? 'bottom-[34%] left-[19%]'
                      : 'bottom-[38%] left-[16%]'
                  }`
            } ${animated ? 'animate-eat-berry-rise-hand' : ''} ${nightFilterClass}`.trim()}
            style={
              handBerry
                ? ({
                    left: `${handBerry.center.x - handBerry.size / 2}%`,
                    top: `${handBerry.center.y - handBerry.size / 2}%`,
                    width: `${handBerry.size}%`,
                    height: `${handBerry.size}%`,
                    transform: `rotate(${handBerry.rotateDeg}deg)`,
                    '--berry-rotate': `${handBerry.rotateDeg}deg`,
                  } as CSSProperties & Record<'--berry-rotate', string>)
                : undefined
            }
          />
        ) : null}
      </SmoothSwap>

      {/* Miguitas al morder */}
      {isBiting ? (
        <div
          aria-hidden="true"
          data-accent="eat-crumbs"
          className="pointer-events-none absolute inset-0 z-20 overflow-visible"
        >
          {getEatCrumbs(species, stage).map((crumb, index) => (
            <span
              key={`${phase}-${index}`}
              className="animate-eat-crumb absolute h-2 w-2 rounded-full"
              style={
                {
                  left: `${crumb.x}%`,
                  top: `${crumb.y}%`,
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
