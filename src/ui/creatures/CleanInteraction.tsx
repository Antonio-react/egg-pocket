import {
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { getCreaturePose } from '../../game/needs.ts'
import type { Mood, SpeciesId, Stage, TimeOfDay } from '../../game/types.ts'
import { getCreatureAsset, getCreatureLayers, SPONGE_ASSET } from './assets.ts'
import { Creature } from './Creature.tsx'
import { EggshellBits } from './EggshellBits.tsx'
import {
  CLEAN_MESSAGE_DONE,
  CLEAN_MESSAGE_SCRUB,
  extractSpriteCells,
  getCleanDisplayMood,
  getDefaultCreatureCells,
  getHitCellsAtPoint,
  SCRUB_HIT_RADIUS_PCT,
} from './metadata.ts'

const CANVAS_SIZE = 384
const BRUSH_RADIUS = 46
const CLEAN_COVERAGE_THRESHOLD = 0.82
const KEYBOARD_STEPS_TO_CLEAN = 5
const CELEBRATE_DURATION_MS = 2000
const REDUCED_CELEBRATE_DURATION_MS = 1200
const MAX_FOAM_BUBBLES = 46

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

/** Posiciones que recorre la esponja al usar el teclado (`Space` / `Enter`). */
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
}

/**
 * Interacción de «Limpiar»: aparece una esponja con espuma que el jugador frota
 * con el dedo sobre la criatura (o con el teclado). Si está sucia, borra la capa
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
}: CleanInteractionProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const sliderRef = useRef<HTMLDivElement | null>(null)
  const isDraggingRef = useRef(false)
  const lastPointRef = useRef<{ x: number; y: number } | null>(null)
  const targetCellsRef = useRef<Set<number>>(getDefaultCreatureCells())
  const scrubbedCellsRef = useRef<Set<number>>(new Set())
  const bubbleCounterRef = useRef(0)
  const lastBubblePointRef = useRef<{ x: number; y: number } | null>(null)
  const keyboardStepsRef = useRef(0)
  const appliedRef = useRef(false)
  const completedRef = useRef(false)
  const phaseRef = useRef<'scrub' | 'celebrate'>('scrub')

  // Congela si empezó sucia y con qué pose: así nunca se redibuja el canvas
  // borrando el progreso si pasan 5 minutos de noche a medias de la limpieza.
  const [initialDirty] = useState(() => mood.dirty)
  const [initialPose] = useState(() =>
    getCreaturePose({ ...mood, sleeping: false, peeking: false }),
  )
  const canvasSizeRef = useRef(CANVAS_SIZE)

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

  const initialLayers = useMemo(
    () => getCreatureLayers(species, stage, initialPose),
    [initialPose, species, stage],
  )
  const isNight = timeOfDay === 'night'
  const displayedMood = useMemo(
    () => getCleanDisplayMood(mood, phase),
    [mood, phase],
  )

  useEffect(() => {
    onMessageChangeRef.current?.(CLEAN_MESSAGE_SCRUB)
    sliderRef.current?.focus({ preventScroll: true })
  }, [])

  // Muestrea la silueta real de la criatura y, si empezó sucia, dibuja su capa borrable.
  useEffect(() => {
    let cancelled = false
    const layers = getCreatureLayers(species, stage, initialPose)
    const loadImage = (src: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image()
        img.onload = () => resolve(img)
        img.onerror = reject
        img.src = src
      })

    if (layers) {
      const mudUrls = layers.mud ? [layers.mud] : []
      Promise.all([loadImage(layers.body), ...mudUrls.map(loadImage)])
        .then(([bodyImg, mudImg]) => {
          if (cancelled) return
          const size = Math.max(
            CANVAS_SIZE,
            bodyImg.naturalWidth || CANVAS_SIZE,
          )
          canvasSizeRef.current = size

          const sampleCanvas = document.createElement('canvas')
          sampleCanvas.width = size
          sampleCanvas.height = size
          const sampleCtx = sampleCanvas.getContext('2d')
          if (!sampleCtx) return
          sampleCtx.drawImage(bodyImg, 0, 0, size, size)
          const data = sampleCtx.getImageData(0, 0, size, size).data
          targetCellsRef.current = extractSpriteCells(data, size, size)

          if (!initialDirty || !mudImg) return
          const canvas = canvasRef.current
          if (!canvas) return
          canvas.width = size
          canvas.height = size
          const ctx = canvas.getContext('2d')
          if (!ctx) return
          ctx.globalCompositeOperation = 'source-over'
          ctx.clearRect(0, 0, size, size)
          ctx.drawImage(mudImg, 0, 0, size, size)
        })
        .catch(() => undefined)
      return () => {
        cancelled = true
      }
    }

    const img = new Image()
    img.onload = () => {
      if (cancelled) return
      canvasSizeRef.current = CANVAS_SIZE
      const sampleCanvas = initialDirty
        ? canvasRef.current
        : document.createElement('canvas')
      if (!sampleCanvas) return
      sampleCanvas.width = CANVAS_SIZE
      sampleCanvas.height = CANVAS_SIZE
      const ctx = sampleCanvas.getContext('2d')
      if (!ctx) return
      ctx.globalCompositeOperation = 'source-over'
      ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
      ctx.drawImage(img, 0, 0, CANVAS_SIZE, CANVAS_SIZE)
      const data = ctx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE).data
      targetCellsRef.current = extractSpriteCells(
        data,
        CANVAS_SIZE,
        CANVAS_SIZE,
      )
    }
    img.src = getCreatureAsset(species, stage, initialPose)
    return () => {
      cancelled = true
    }
  }, [initialDirty, initialPose, species, stage])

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
    const size = canvasSizeRef.current
    const cx = (xPct / 100) * size
    const cy = (yPct / 100) * size
    const r = BRUSH_RADIUS * (size / CANVAS_SIZE) * radiusScale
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

      const hits = getHitCellsAtPoint(
        xPct,
        yPct,
        targetCellsRef.current,
        SCRUB_HIT_RADIUS_PCT * radiusScale,
      )
      if (hits.length === 0) return

      for (const cell of hits) {
        scrubbedCellsRef.current.add(cell)
      }

      // Añade burbujas de espuma espaciadas por donde pasa la esponja sobre la criatura.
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

      const targetSize = Math.max(1, targetCellsRef.current.size)
      const cellCoverage =
        scrubbedCellsRef.current.size / (targetSize * CLEAN_COVERAGE_THRESHOLD)
      const stepProgress = keyboardStepsRef.current / KEYBOARD_STEPS_TO_CLEAN
      const nextProgress = Math.min(1, Math.max(cellCoverage, stepProgress))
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
      {/* Criatura limpia debajo; al terminar celebra contenta durante 2 s */}
      <div className="pointer-events-none h-full w-full">
        <Creature
          species={species}
          stage={stage}
          mood={displayedMood}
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
          <EggshellBits species={species} timeOfDay={timeOfDay} />
        </div>
      ) : null}

      {/* En criaturas por capas, la cara incómoda se mantiene entera mientras se borra solo el barro */}
      {initialDirty && phase === 'scrub' && initialLayers?.face ? (
        <img
          src={initialLayers.face}
          alt=""
          aria-hidden="true"
          data-layer="creature-face"
          draggable={false}
          className={`pointer-events-none absolute inset-0 h-full w-full object-contain ${
            isNight ? 'brightness-[0.82] saturate-[0.92]' : ''
          }`.trim()}
        />
      ) : null}

      {/* Capa sucia borrable con la esponja */}
      {initialDirty && phase === 'scrub' ? (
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
          ref={sliderRef}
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
