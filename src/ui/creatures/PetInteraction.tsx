import {
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { Mood, SpeciesId, Stage, TimeOfDay } from '../../game/types.ts'
import { Creature } from './Creature.tsx'
import { PET_HEAD_ZONE } from './metadata.ts'

const STROKES_TO_COMPLETE = 3
const STROKE_DISTANCE_PCT = 24
const STROKE_COOLDOWN_MS = 280
const CELEBRATE_DURATION_MS = 1300
const REDUCED_CELEBRATE_DURATION_MS = 800

export const PET_MESSAGE_GUIDE = 'Acaríciale la cabeza con el dedo.'
export const PET_MESSAGE_DONE = '¡Qué mimo tan bueno!'

interface RisingHeart {
  id: number
  x: number
  y: number
  scale: number
  delay: number
}

const CELEBRATE_HEARTS: ReadonlyArray<{
  x: number
  y: number
  scale: number
  delay: number
}> = [
  { x: 20, y: 24, scale: 0.9, delay: 0 },
  { x: 34, y: 12, scale: 1.05, delay: 0.08 },
  { x: 50, y: 6, scale: 1.15, delay: 0.14 },
  { x: 66, y: 12, scale: 1.05, delay: 0.2 },
  { x: 80, y: 24, scale: 0.9, delay: 0.26 },
  { x: 48, y: 20, scale: 0.95, delay: 0.32 },
]

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function PixelHeart({
  className = '',
  style,
}: {
  className?: string
  style?: React.CSSProperties
}) {
  return (
    <svg
      viewBox="0 0 12 11"
      aria-hidden="true"
      className={className}
      style={style}
    >
      <path
        d="M2 0h2v1h1v1h2V1h1V0h2v1h1v1h1v3h-1v1h-1v1H9v1H8v1H7v1H5V9H4V8H3V7H2V6H1V5H0V2h1V1h1V0z"
        fill="#a8264e"
      />
      <path
        d="M2 1h2v1h1v1h2V2h1V1h2v1h1v3h-1v1H9v1H8v1H7v1H5V8H4V7H3V6H2V5H1V2h1V1z"
        fill="#ff5c8a"
      />
      <rect x="2" y="2" width="1" height="2" fill="#ffc2d4" />
    </svg>
  )
}

export interface PetInteractionProps {
  species: SpeciesId
  stage?: Stage
  mood: Mood
  timeOfDay?: TimeOfDay
  eggshell?: boolean
  className?: string
  /** Se llama una sola vez al completar la tercera caricia (felicidad +24). */
  onApply: () => void
  /** Se llama al terminar la celebración final. */
  onComplete: () => void
  onMessageChange?: (message: string) => void
  /** Expone una caricia para el botón accesible «Acariciar» de la barra inferior. */
  stepRef?: RefObject<(() => void) | null>
}

/**
 * Interacción de «Mimar»: una luz suave se mueve sobre la cabeza indicando dónde
 * acariciar. Al arrastrar, la luz sigue al dedo, la criatura se inclina hacia él,
 * cierra los ojos sonriendo (salvo si está sucia, que sigue viéndose sucia) y
 * salen corazones hasta completar 3 caricias.
 */
export function PetInteraction({
  species,
  stage = 1,
  mood,
  timeOfDay = 'day',
  eggshell = false,
  className = 'h-40 w-40',
  onApply,
  onComplete,
  onMessageChange,
  stepRef,
}: PetInteractionProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const isDraggingRef = useRef(false)
  const lastPointRef = useRef<{ x: number; y: number } | null>(null)
  const dragAccumRef = useRef(0)
  const lastStrokeAtRef = useRef(0)
  const strokesRef = useRef(0)
  const heartIdRef = useRef(0)
  const appliedRef = useRef(false)
  const completedRef = useRef(false)
  const phaseRef = useRef<'petting' | 'celebrate'>('petting')

  const onApplyRef = useRef(onApply)
  const onCompleteRef = useRef(onComplete)
  const onMessageChangeRef = useRef(onMessageChange)
  useEffect(() => {
    onApplyRef.current = onApply
    onCompleteRef.current = onComplete
    onMessageChangeRef.current = onMessageChange
  }, [onApply, onComplete, onMessageChange])

  const head = PET_HEAD_ZONE[species]
  const headCenterX = head.x + head.width / 2
  const headCenterY = head.y + head.height / 2

  const [phase, setPhase] = useState<'petting' | 'celebrate'>('petting')
  const [strokes, setStrokes] = useState(0)
  const [hasInteracted, setHasInteracted] = useState(false)
  const [haloPos, setHaloPos] = useState({ x: headCenterX, y: headCenterY })
  const [tiltDeg, setTiltDeg] = useState(0)
  const [hearts, setHearts] = useState<RisingHeart[]>([])

  // Si está sucia, conserva siempre su aspecto sucio y solo salen los corazones.
  const displayedMood = useMemo<Mood>(() => {
    if (mood.dirty) {
      return {
        ...mood,
        sleeping: false,
        peeking: false,
      }
    }
    if (hasInteracted || phase === 'celebrate') {
      return {
        base: 'happy',
        dirty: false,
        hungry: mood.hungry,
        unhappy: false,
        sleeping: false,
        peeking: false,
      }
    }
    return {
      ...mood,
      sleeping: false,
      peeking: false,
    }
  }, [hasInteracted, mood, phase])

  useEffect(() => {
    onMessageChangeRef.current?.(PET_MESSAGE_GUIDE)
  }, [])

  const finishPetting = useCallback(() => {
    if (phaseRef.current === 'celebrate') return
    phaseRef.current = 'celebrate'
    setPhase('celebrate')
    setTiltDeg(0)
    if (!appliedRef.current) {
      appliedRef.current = true
      onApplyRef.current()
    }
    onMessageChangeRef.current?.(PET_MESSAGE_DONE)

    setHearts((prev) => [
      ...prev,
      ...CELEBRATE_HEARTS.map((h) => ({
        id: ++heartIdRef.current,
        x: headCenterX + (h.x - 50) * 0.9,
        y: head.y + h.y * 0.6,
        scale: h.scale,
        delay: h.delay,
      })),
    ])

    const delayMs = prefersReducedMotion()
      ? REDUCED_CELEBRATE_DURATION_MS
      : CELEBRATE_DURATION_MS
    window.setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true
        onCompleteRef.current()
      }
    }, delayMs)
  }, [head.y, headCenterX])

  const registerStroke = useCallback(
    (xPct?: number) => {
      if (phaseRef.current !== 'petting') return
      const nextCount = strokesRef.current + 1
      strokesRef.current = nextCount
      setStrokes(nextCount)
      setHasInteracted(true)

      const spawnX =
        xPct !== undefined
          ? Math.max(16, Math.min(84, xPct))
          : headCenterX + (nextCount % 2 === 0 ? 1 : -1) * 8
      setHearts((prev) => [
        ...prev,
        {
          id: ++heartIdRef.current,
          x: spawnX,
          y: head.y + 4,
          scale: 1,
          delay: 0,
        },
      ])

      if (nextCount >= STROKES_TO_COMPLETE) {
        finishPetting()
      }
    },
    [finishPetting, head.y, headCenterX],
  )

  const performStep = useCallback(() => {
    if (phaseRef.current !== 'petting') return
    const side = strokesRef.current % 2 === 0 ? -1 : 1
    setHaloPos({ x: headCenterX + side * 12, y: headCenterY })
    setTiltDeg(side * 4)
    registerStroke(headCenterX + side * 6)
    window.setTimeout(() => {
      if (phaseRef.current === 'petting' && !isDraggingRef.current) {
        setTiltDeg(0)
      }
    }, 300)
  }, [headCenterX, headCenterY, registerStroke])

  useEffect(() => {
    if (!stepRef) return
    stepRef.current = performStep
    return () => {
      if (stepRef.current === performStep) {
        stepRef.current = null
      }
    }
  }, [performStep, stepRef])

  function getRelativePercent(clientX: number, clientY: number) {
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0 || rect.height === 0) return null
    return {
      x: Math.max(
        -10,
        Math.min(110, ((clientX - rect.left) / rect.width) * 100),
      ),
      y: Math.max(
        -10,
        Math.min(110, ((clientY - rect.top) / rect.height) * 100),
      ),
    }
  }

  function isNearHead(pos: { x: number; y: number }): boolean {
    const padX = 18
    const padY = 18
    return (
      pos.x >= head.x - padX &&
      pos.x <= head.x + head.width + padX &&
      pos.y >= head.y - padY &&
      pos.y <= head.y + head.height + padY
    )
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (phaseRef.current !== 'petting') return
    event.currentTarget.setPointerCapture?.(event.pointerId)
    isDraggingRef.current = true
    const pos = getRelativePercent(event.clientX, event.clientY)
    if (!pos) return
    lastPointRef.current = pos
    dragAccumRef.current = 0
    setHasInteracted(true)
    setHaloPos(pos)
    setTiltDeg(Math.max(-5, Math.min(5, (pos.x - headCenterX) * 0.14)))
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!isDraggingRef.current || phaseRef.current !== 'petting') return
    const pos = getRelativePercent(event.clientX, event.clientY)
    if (!pos) return
    setHaloPos(pos)
    setTiltDeg(Math.max(-5, Math.min(5, (pos.x - headCenterX) * 0.14)))

    const prev = lastPointRef.current
    lastPointRef.current = pos
    if (!prev || !isNearHead(pos)) return

    dragAccumRef.current += Math.hypot(pos.x - prev.x, pos.y - prev.y)
    const now = Date.now()
    if (
      dragAccumRef.current >= STROKE_DISTANCE_PCT &&
      now - lastStrokeAtRef.current >= STROKE_COOLDOWN_MS
    ) {
      dragAccumRef.current = 0
      lastStrokeAtRef.current = now
      registerStroke(pos.x)
    }
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    isDraggingRef.current = false
    lastPointRef.current = null
    dragAccumRef.current = 0
    setTiltDeg(0)
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault()
      performStep()
    }
  }

  return (
    <div
      ref={containerRef}
      data-interaction="pet"
      data-phase={phase}
      data-strokes={strokes}
      className={`relative inline-flex select-none items-center justify-center ${className}`.trim()}
    >
      {/* Criatura inclinándose suavemente hacia el dedo */}
      <div
        className="h-full w-full transition-transform duration-150 ease-out motion-reduce:transform-none motion-reduce:transition-none"
        style={{
          transformOrigin: '50% 90%',
          transform: tiltDeg !== 0 ? `rotate(${tiltDeg}deg)` : undefined,
        }}
      >
        <Creature
          species={species}
          stage={stage}
          mood={displayedMood}
          timeOfDay={timeOfDay}
          eggshell={eggshell}
          className="h-full w-full"
        />
      </div>

      {/* Luz guía suave sobre la cabeza (antes de tocar o siguiendo el dedo) */}
      {phase === 'petting' ? (
        <div
          aria-hidden="true"
          data-layer="pet-halo"
          className={`pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-full ${
            hasInteracted ? '' : 'animate-pet-halo-guide'
          }`.trim()}
          style={{
            left: `${haloPos.x}%`,
            top: `${haloPos.y}%`,
            width: '44%',
            height: '44%',
            background:
              'radial-gradient(circle, rgba(255,248,220,0.72) 0%, rgba(255,232,184,0.34) 45%, rgba(255,220,160,0) 72%)',
          }}
        />
      ) : null}

      {/* Corazones que suben con cada caricia y en arco al completar la 3.ª */}
      <div
        aria-hidden="true"
        data-accent="pet-hearts"
        className="pointer-events-none absolute inset-0 z-20 overflow-visible"
      >
        {hearts.map((heart) => (
          <PixelHeart
            key={heart.id}
            className="animate-pet-heart-rise absolute -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_1px_1px_rgba(35,38,59,0.4)]"
            style={{
              left: `${heart.x}%`,
              top: `${heart.y}%`,
              width: `${18 * heart.scale}px`,
              height: `${16 * heart.scale}px`,
              animationDelay: `${heart.delay}s`,
            }}
          />
        ))}
      </div>

      {/* Zona táctil ampliada y enfocable con teclado */}
      {phase === 'petting' ? (
        <div
          role="slider"
          tabIndex={0}
          aria-label="Acariciar la cabeza"
          aria-valuemin={0}
          aria-valuemax={STROKES_TO_COMPLETE}
          aria-valuenow={strokes}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={handleKeyDown}
          className="absolute -inset-8 z-30 cursor-grab touch-none rounded-2xl active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        />
      ) : null}
    </div>
  )
}
