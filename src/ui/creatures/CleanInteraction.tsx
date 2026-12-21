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
import { getCreaturePose } from '../../game/needs.ts'
import type { Mood, SpeciesId, Stage, TimeOfDay } from '../../game/types.ts'
import { getCreatureAsset, SPONGE_ASSET } from './assets.ts'
import { Creature } from './Creature.tsx'
import { EggshellBits } from './EggshellBits.tsx'

const CANVAS_SIZE = 384
const BRUSH_RADIUS = 46
const GRID_SIZE = 6
const TOTAL_CELLS = GRID_SIZE * GRID_SIZE
const CLEAN_COVERAGE_THRESHOLD = 0.78
const KEYBOARD_STEPS_TO_CLEAN = 5
const CELEBRATE_DURATION_MS = 1200
const REDUCED_CELEBRATE_DURATION_MS = 800
const MAX_FOAM_BUBBLES = 46

export const CLEAN_MESSAGE_SCRUB = 'Frota con el dedo hasta que quede limpio.'
export const CLEAN_MESSAGE_DONE = '¡Ha quedado reluciente!'

interface FoamBubble {
  id: number
  x: number
  y: number
  size: number
}

interface CleanSpark {
  id: number
  x: number
  y: number
  size: number
  delay: number
  color: string
}

const CELEBRATE_SPARKS: readonly CleanSpark[] = [
  { id: 0, x: 18, y: 24, size: 12, delay: 0, color: '#ffffff' },
  { id: 1, x: 82, y: 20, size: 14, delay: 0.08, color: '#bfe9ff' },
  { id: 2, x: 24, y: 68, size: 10, delay: 0.14, color: '#bfe9ff' },
  { id: 3, x: 78, y: 64, size: 12, delay: 0.2, color: '#ffffff' },
  { id: 4, x: 50, y: 12, size: 15, delay: 0.12, color: '#fff6b8' },
  { id: 5, x: 14, y: 46, size: 9, delay: 0.26, color: '#ffffff' },
  { id: 6, x: 86, y: 44, size: 11, delay: 0.18, color: '#bfe9ff' },
  { id: 7, x: 52, y: 80, size: 10, delay: 0.06, color: '#ffffff' },
]

/** Posiciones que recorre la esponja al usar el botón «Frotar» o el teclado. */
const KEYBOARD_SWEEP_POINTS: ReadonlyArray<{ x: number; y: number }> = [
  { x: 50, y: 28 },
  { x: 34, y: 48 },
  { x: 66, y: 48 },
  { x: 40, y: 70 },
  { x: 62, y: 70 },
]

/** Puntos de espuma extra que van cubriendo la esponja según avanza la limpieza. */
const SPONGE_FOAM_PUFFS: ReadonlyArray<{
  x: number
  y: number
  size: number
  threshold: number
}> = [
  { x: 22, y: 74, size: 22, threshold: 0.08 },
  { x: 78, y: 72, size: 24, threshold: 0.16 },
  { x: 50, y: 82, size: 26, threshold: 0.28 },
  { x: 18, y: 48, size: 22, threshold: 0.42 },
  { x: 82, y: 46, size: 22, threshold: 0.56 },
  { x: 36, y: 26, size: 24, threshold: 0.68 },
  { x: 66, y: 28, size: 24, threshold: 0.8 },
  { x: 50, y: 46, size: 28, threshold: 0.9 },
]

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/** Devuelve el ánimo limpio equivalente para mostrar debajo mientras se frota el barro. */
function getCleanUnderlyingMood(mood: Mood): Mood {
  return {
    ...mood,
    dirty: false,
  }
}

export interface CleanInteractionProps {
  species: SpeciesId
  stage?: Stage
  mood: Mood
  timeOfDay?: TimeOfDay
  eggshell?: boolean
  className?: string
  /** Se llama una sola vez al completar la limpieza (sube la higiene a 100). */
  onApply: () => void
  /** Se llama al terminar la celebración final. */
  onComplete: () => void
  onMessageChange?: (message: string) => void
  /** Expone un paso de frotado para el botón accesible «Frotar» de la barra inferior. */
  stepRef?: RefObject<(() => void) | null>
}

/**
 * Interacción de «Limpiar»: aparece una esponja con espuma que el jugador frota
 * con el dedo (o con el botón/teclado). Si la criatura está sucia, borra la capa
 * sucia por donde pasa la esponja dejando espuma acumulada hasta relucir.
 */
export function CleanInteraction({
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
}: CleanInteractionProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const isDraggingRef = useRef(false)
  const lastPointRef = useRef<{ x: number; y: number } | null>(null)
  const scrubbedCellsRef = useRef<Set<number>>(new Set())
  const bubbleCounterRef = useRef(0)
  const lastBubblePointRef = useRef<{ x: number; y: number } | null>(null)
  const keyboardStepsRef = useRef(0)
  const distanceRef = useRef(0)
  const appliedRef = useRef(false)
  const completedRef = useRef(false)
  const phaseRef = useRef<'scrub' | 'celebrate'>('scrub')

  const onApplyRef = useRef(onApply)
  const onCompleteRef = useRef(onComplete)
  const onMessageChangeRef = useRef(onMessageChange)
  useEffect(() => {
    onApplyRef.current = onApply
    onCompleteRef.current = onComplete
    onMessageChangeRef.current = onMessageChange
  }, [onApply, onComplete, onMessageChange])

  const [phase, setPhase] = useState<'scrub' | 'celebrate'>('scrub')
  const [hasInteracted, setHasInteracted] = useState(false)
  const [spongePos, setSpongePos] = useState({ x: 86, y: 20 })
  const [progress, setProgress] = useState(0)
  const [bubbles, setBubbles] = useState<FoamBubble[]>([])

  const isNight = timeOfDay === 'night'
  const dirtyPose = useMemo(() => getCreaturePose(mood), [mood])
  const cleanMood = useMemo(() => getCleanUnderlyingMood(mood), [mood])
  const happyMood = useMemo<Mood>(
    () => ({
      base: 'happy',
      dirty: false,
      hungry: mood.hungry,
      unhappy: false,
      sleeping: false,
      peeking: false,
    }),
    [mood.hungry],
  )

  useEffect(() => {
    onMessageChangeRef.current?.(CLEAN_MESSAGE_SCRUB)
  }, [])

  // Dibuja el sprite sucio encima del limpio para ir borrándolo con destination-out.
  useEffect(() => {
    if (!mood.dirty) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let cancelled = false
    const img = new Image()
    img.onload = () => {
      if (cancelled) return
      ctx.globalCompositeOperation = 'source-over'
      ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
      ctx.drawImage(img, 0, 0, CANVAS_SIZE, CANVAS_SIZE)
    }
    img.src = getCreatureAsset(species, stage, dirtyPose)
    return () => {
      cancelled = true
    }
  }, [dirtyPose, mood.dirty, species, stage])

  const finishCleaning = useCallback(() => {
    if (phaseRef.current === 'celebrate') return
    phaseRef.current = 'celebrate'
    setPhase('celebrate')
    setProgress(1)
    if (!appliedRef.current) {
      appliedRef.current = true
      onApplyRef.current()
    }
    onMessageChangeRef.current?.(CLEAN_MESSAGE_DONE)

    const delayMs = prefersReducedMotion()
      ? REDUCED_CELEBRATE_DURATION_MS
      : CELEBRATE_DURATION_MS
    window.setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true
        onCompleteRef.current()
      }
    }, delayMs)
  }, [])

  const eraseAt = useCallback((xPct: number, yPct: number, radiusScale = 1) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const cx = (xPct / 100) * CANVAS_SIZE
    const cy = (yPct / 100) * CANVAS_SIZE
    const r = BRUSH_RADIUS * radiusScale
    const gradient = ctx.createRadialGradient(cx, cy, r * 0.25, cx, cy, r)
    gradient.addColorStop(0, 'rgba(0,0,0,1)')
    gradient.addColorStop(0.7, 'rgba(0,0,0,0.92)')
    gradient.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillStyle = gradient
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fill()
  }, [])

  const markScrub = useCallback(
    (xPct: number, yPct: number, radiusScale = 1) => {
      if (phaseRef.current !== 'scrub') return

      eraseAt(xPct, yPct, radiusScale)

      // Marca celdas dentro de la zona de la criatura.
      const col = Math.floor(
        (Math.max(8, Math.min(92, xPct)) - 8) / (84 / GRID_SIZE),
      )
      const row = Math.floor(
        (Math.max(8, Math.min(92, yPct)) - 8) / (84 / GRID_SIZE),
      )
      const clampedCol = Math.max(0, Math.min(GRID_SIZE - 1, col))
      const clampedRow = Math.max(0, Math.min(GRID_SIZE - 1, row))
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const r = clampedRow + dr
          const c = clampedCol + dc
          if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
            if (Math.abs(dr) + Math.abs(dc) <= 1 || radiusScale > 1.2) {
              scrubbedCellsRef.current.add(r * GRID_SIZE + c)
            }
          }
        }
      }

      // Añade burbujas de espuma espaciadas por donde pasa la esponja.
      const lastBubble = lastBubblePointRef.current
      const distFromBubble = lastBubble
        ? Math.hypot(xPct - lastBubble.x, yPct - lastBubble.y)
        : Infinity
      if (distFromBubble >= 10) {
        lastBubblePointRef.current = { x: xPct, y: yPct }
        const id = ++bubbleCounterRef.current
        const size = 12 + (id % 4) * 4
        setBubbles((prev) => {
          const next = [...prev, { id, x: xPct, y: yPct, size }]
          return next.length > MAX_FOAM_BUBBLES
            ? next.slice(next.length - MAX_FOAM_BUBBLES)
            : next
        })
      }

      const cellCoverage = scrubbedCellsRef.current.size / TOTAL_CELLS
      const distanceProgress = distanceRef.current / 480
      const stepProgress = keyboardStepsRef.current / KEYBOARD_STEPS_TO_CLEAN
      const nextProgress = Math.min(
        1,
        Math.max(
          cellCoverage / CLEAN_COVERAGE_THRESHOLD,
          distanceProgress,
          stepProgress,
        ),
      )
      setProgress(nextProgress)

      if (nextProgress >= 1) {
        finishCleaning()
      }
    },
    [eraseAt, finishCleaning],
  )

  const performStep = useCallback(() => {
    if (phaseRef.current !== 'scrub') return
    setHasInteracted(true)
    const stepIndex = keyboardStepsRef.current
    const target =
      KEYBOARD_SWEEP_POINTS[stepIndex % KEYBOARD_SWEEP_POINTS.length]
    keyboardStepsRef.current += 1
    setSpongePos(target)
    markScrub(target.x, target.y, 1.8)
    markScrub(target.x - 8, target.y + 4, 1.4)
    markScrub(target.x + 8, target.y - 4, 1.4)
  }, [markScrub])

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
    const x = ((clientX - rect.left) / rect.width) * 100
    const y = ((clientY - rect.top) / rect.height) * 100
    return {
      x: Math.max(-12, Math.min(112, x)),
      y: Math.max(-12, Math.min(112, y)),
    }
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (phaseRef.current !== 'scrub') return
    event.currentTarget.setPointerCapture?.(event.pointerId)
    isDraggingRef.current = true
    setHasInteracted(true)
    const pos = getRelativePercent(event.clientX, event.clientY)
    if (!pos) return
    lastPointRef.current = pos
    setSpongePos(pos)
    markScrub(pos.x, pos.y)
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!isDraggingRef.current || phaseRef.current !== 'scrub') return
    const pos = getRelativePercent(event.clientX, event.clientY)
    if (!pos) return
    const prev = lastPointRef.current
    if (prev) {
      const stepDist = Math.hypot(pos.x - prev.x, pos.y - prev.y)
      distanceRef.current += stepDist
      // Rellena trazos rápidos para que no queden huecos sin borrar.
      if (stepDist > 12) {
        const steps = Math.ceil(stepDist / 10)
        for (let i = 1; i < steps; i++) {
          const t = i / steps
          markScrub(
            prev.x + (pos.x - prev.x) * t,
            prev.y + (pos.y - prev.y) * t,
          )
        }
      }
    }
    lastPointRef.current = pos
    setSpongePos(pos)
    markScrub(pos.x, pos.y)
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    isDraggingRef.current = false
    lastPointRef.current = null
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

  const percent = Math.round(progress * 100)
  const eggshellFade =
    phase === 'celebrate' ? 0 : Math.max(0, 1 - progress * 1.15)

  return (
    <div
      ref={containerRef}
      data-interaction="clean"
      data-phase={phase}
      className={`relative inline-flex select-none items-center justify-center ${className}`.trim()}
    >
      {/* Criatura limpia debajo; al terminar celebra contenta */}
      <div
        className="pointer-events-none h-full w-full"
        style={eggshell && phase === 'scrub' ? { opacity: 1 } : undefined}
      >
        <Creature
          species={species}
          stage={stage}
          mood={phase === 'celebrate' ? happyMood : cleanMood}
          timeOfDay={timeOfDay}
          animated={phase === 'celebrate'}
          eggshell={false}
          className="h-full w-full"
        />
      </div>

      {/* Cáscara del nacimiento: se desvanece mientras se limpia y se quita al acabar */}
      {eggshell && eggshellFade > 0 ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ opacity: eggshellFade }}
        >
          <EggshellBits species={species} />
        </div>
      ) : null}

      {/* Capa sucia borrable con la esponja */}
      {mood.dirty && phase === 'scrub' ? (
        <canvas
          ref={canvasRef}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          aria-hidden="true"
          data-layer="dirty-overlay"
          className={`pointer-events-none absolute inset-0 h-full w-full ${
            isNight ? 'brightness-[0.82] saturate-[0.92]' : ''
          }`.trim()}
        />
      ) : null}

      {/* Burbujas de espuma dejadas por la esponja */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 overflow-visible transition-opacity duration-300 ${
          phase === 'celebrate' ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {bubbles.map((bubble) => (
          <span
            key={bubble.id}
            className="animate-clean-foam-pop absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#8aa6c4]/75 bg-white shadow-[inset_-2px_-2px_0_#d8e8f8]"
            style={{
              left: `${bubble.x}%`,
              top: `${bubble.y}%`,
              width: `${bubble.size}px`,
              height: `${bubble.size}px`,
            }}
          />
        ))}
      </div>

      {/* Esponja anime con espuma creciente */}
      {phase === 'scrub' ? (
        <div
          aria-hidden="true"
          data-layer="sponge"
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2"
          style={{
            left: `${spongePos.x}%`,
            top: `${spongePos.y}%`,
            width: '48%',
            height: '48%',
          }}
        >
          <div
            className={`relative h-full w-full ${
              hasInteracted ? '' : 'animate-clean-sponge-idle'
            }`.trim()}
          >
            <img
              src={SPONGE_ASSET}
              alt=""
              draggable={false}
              className="h-full w-full object-contain drop-shadow-[0_3px_4px_rgba(25,30,50,0.35)]"
            />
            {SPONGE_FOAM_PUFFS.map((puff, index) =>
              progress >= puff.threshold ? (
                <span
                  key={index}
                  className="animate-clean-foam-pop absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#8aa6c4]/80 bg-white shadow-[inset_-2px_-2px_0_#d8e8f8]"
                  style={{
                    left: `${puff.x}%`,
                    top: `${puff.y}%`,
                    width: `${puff.size}%`,
                    height: `${puff.size}%`,
                  }}
                />
              ) : null,
            )}
          </div>
        </div>
      ) : (
        /* Chispas azul-blancas al terminar de limpiar */
        <svg
          viewBox="0 0 100 100"
          aria-hidden="true"
          data-accent="clean-sparkles"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
        >
          {CELEBRATE_SPARKS.map((spark) => (
            <path
              key={spark.id}
              d={`M ${spark.x} ${spark.y - spark.size / 2} Q ${spark.x + 1.5} ${spark.y - 1.5} ${spark.x + spark.size / 2} ${spark.y} Q ${spark.x + 1.5} ${spark.y + 1.5} ${spark.x} ${spark.y + spark.size / 2} Q ${spark.x - 1.5} ${spark.y + 1.5} ${spark.x - spark.size / 2} ${spark.y} Q ${spark.x - 1.5} ${spark.y - 1.5} ${spark.x} ${spark.y - spark.size / 2} Z`}
              fill={spark.color}
              stroke="#68b6e8"
              strokeWidth="0.9"
              className="animate-clean-sparkle"
              style={{ animationDelay: `${spark.delay}s` }}
            />
          ))}
        </svg>
      )}

      {/* Zona táctil ampliada y enfocable con teclado */}
      {phase === 'scrub' ? (
        <div
          role="slider"
          tabIndex={0}
          aria-label="Frotar con la esponja para limpiar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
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
