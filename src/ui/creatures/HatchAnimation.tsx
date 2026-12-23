import { type CSSProperties, useEffect, useRef } from 'react'
import { INITIAL_NEEDS, calculateMood } from '../../game/needs.ts'
import type { SpeciesId } from '../../game/types.ts'
import { CAMPFIRE_ASSETS, getEggAsset } from './assets.ts'
import { Creature } from './Creature.tsx'
import { EggshellBits } from './EggshellBits.tsx'

/** Lo que dura la eclosión: brillo y grietas, destello, la luz toma su forma, colores y saltito. */
export const HATCH_ANIMATION_MS = 6300

/** Con «reducir movimiento», el huevo solo se funde en la criatura. */
const REDUCED_HATCH_ANIMATION_MS = 1000

/** Grietas del huevo, desde el centro hacia fuera (las mismas del boceto de la #68). */
const CRACKS = [
  'M50 48 44 40 49 33 43 24 47 15',
  'M50 48 59 42 57 34 66 29',
  'M50 48 60 53 66 48 73 55',
  'M50 48 47 58 54 65 49 75 55 84',
  'M50 48 40 52 36 46 28 52',
  'M47 58 38 64 37 72 30 74',
  'M54 65 63 68 65 76',
]

/** Cada grieta empieza 0,16 s después de la anterior, a partir del segundo 1. */
const CRACK_START_S = 1
const CRACK_STEP_S = 0.16

/** La recién nacida tiene saciedad 75, higiene 49 y felicidad 100: dibujo normal, despierta. */
const NEWBORN_MOOD = calculateMood(INITIAL_NEEDS)

/** Antes del saltito sonríe, como en el boceto. */
const SMILING_MOOD = { ...NEWBORN_MOOD, base: 'happy' as const }

/** Momentos en que cambia el texto: al tocar el huevo y cuando la criatura toca el suelo (4,3 s). */
const STAGE_TIMES_MS = { hatching: 0, born: 4300 } as const

export type HatchStage = keyof typeof STAGE_TIMES_MS

interface Spark {
  x: number
  y: number
  delay: number
  duration: number
  color: string
  kind: 'gold' | 'blue'
}

/** Chispas que salen en círculo desde el huevo, cada una a su distancia. */
function burst(
  count: number,
  minDistance: number,
  maxDistance: number,
  delay: number,
  duration: number,
): Spark[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * 2 * Math.PI + 0.4
    const distance = index % 2 === 0 ? maxDistance : minDistance
    return {
      x: Math.round(Math.cos(angle) * distance),
      y: Math.round(Math.sin(angle) * distance),
      delay,
      duration,
      color: index % 3 === 0 ? '#fff3a8' : '#ffd95a',
      kind: 'gold',
    }
  })
}

/**
 * Destellos azules que suben alrededor mientras la criatura está blanca (3,4 a 4,9 s),
 * repartidos a los lados y a distintas alturas.
 */
const BLUE_SPARKS: Spark[] = Array.from({ length: 14 }, (_, index) => ({
  x: Math.round(((index * 37) % 170) - 85),
  y: -50,
  delay: 3.4 + (index * 1.5) / 14,
  duration: 0.9,
  color: index % 2 === 0 ? '#bfe9ff' : '#ffffff',
  kind: 'blue' as const,
}))

/** Unas pocas al rajarse (1,5 s), muchas con el destello (2,8 s) y las azules. */
const SPARKS: Spark[] = [
  ...burst(8, 40, 60, 1.5, 0.9),
  ...burst(24, 80, 130, 2.8, 1.1),
  ...BLUE_SPARKS,
]

/**
 * Luz cálida detrás del huevo. Con los mismos pasos que el halo de la luna: baja
 * cada vez más despacio para que no se vea dónde termina.
 */
const HALO_GRADIENT = `radial-gradient(closest-side, ${[
  [0, 'rgba(255, 233, 160, 0.6)'],
  [27, 'rgba(255, 214, 120, 0.5)'],
  [36, 'rgba(255, 170, 70, 0.3)'],
  [48, 'rgba(255, 157, 46, 0.16)'],
  [62, 'rgba(255, 157, 46, 0.065)'],
  [80, 'rgba(255, 157, 46, 0.018)'],
  [100, 'rgba(255, 157, 46, 0)'],
]
  .map(([stop, color]) => `${color} ${stop}%`)
  .join(', ')})`

/** Altura del centro del huevo sobre el suelo de la fogata, en px (mb-16 + medio huevo). */
const EGG_CENTER_PX = 120

export interface HatchAnimationProps {
  species: SpeciesId
  /** Avisa cuando cambia el momento, para cambiar el texto. */
  onStageChange?: (stage: HatchStage) => void
  /** Se llama una vez, al terminar la animación. */
  onComplete: () => void
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Eclosión sobre la fogata apagada, con las mismas medidas que `Egg` para que el
 * huevo no salte: el huevo brilla, tiembla y se raja, un destello lo vuelve
 * blanco, la luz toma la forma de la criatura, recupera sus colores y da un saltito.
 */
export function HatchAnimation({
  species,
  onStageChange,
  onComplete,
}: HatchAnimationProps) {
  const eggSrc = getEggAsset(species)

  // Así unas funciones nuevas en cada render no reinician la cuenta.
  const onCompleteRef = useRef(onComplete)
  const onStageChangeRef = useRef(onStageChange)
  useEffect(() => {
    onCompleteRef.current = onComplete
    onStageChangeRef.current = onStageChange
  }, [onComplete, onStageChange])

  useEffect(() => {
    if (prefersReducedMotion()) {
      onStageChangeRef.current?.('born')
      const id = setTimeout(
        () => onCompleteRef.current(),
        REDUCED_HATCH_ANIMATION_MS,
      )
      return () => clearTimeout(id)
    }

    const ids = [
      setTimeout(
        () => onStageChangeRef.current?.('hatching'),
        STAGE_TIMES_MS.hatching,
      ),
      setTimeout(() => onStageChangeRef.current?.('born'), STAGE_TIMES_MS.born),
      setTimeout(() => onCompleteRef.current(), HATCH_ANIMATION_MS),
    ]
    return () => ids.forEach(clearTimeout)
  }, [])

  return (
    <div className="relative inline-flex h-44 w-33.5 items-end justify-center select-none">
      {/* Luz cálida detrás del huevo, que crece mientras brilla */}
      <div
        aria-hidden="true"
        className="animate-hatch-halo pointer-events-none absolute -bottom-2.5 left-1/2 z-0 -ml-32.5 size-65 opacity-0"
        style={{ background: HALO_GRADIENT }}
      />

      <img
        src={CAMPFIRE_ASSETS.unlit}
        alt="Fogata apagada"
        draggable={false}
        decoding="async"
        className="animate-hatch-campfire-out pointer-events-none absolute bottom-0 left-1/2 z-10 -ml-16.75 size-33.5 object-contain"
      />

      <div
        aria-hidden="true"
        className="animate-hatch-egg relative z-20 mb-16 h-28 w-28"
      >
        <img
          src={eggSrc}
          alt=""
          draggable={false}
          decoding="async"
          className="animate-hatch-egg-light h-full w-full object-contain"
        />
        <svg
          viewBox="0 0 100 100"
          className="animate-hatch-cracks absolute inset-0 h-full w-full overflow-visible drop-shadow-[0_0_3px_#fff3a8]"
        >
          {CRACKS.map((d, index) => (
            <path
              key={d}
              d={d}
              pathLength={1}
              fill="none"
              stroke="#fffbe0"
              strokeWidth={2.6}
              strokeLinejoin="bevel"
              className="animate-hatch-crack-line"
              style={{
                animationDelay: `${CRACK_START_S + index * CRACK_STEP_S}s`,
              }}
            />
          ))}
        </svg>
      </div>

      {/* Restos de cáscara: salen en el destello, cuando desaparece el huevo, y se
          quedan en el suelo. Con la misma caja que la criatura, para que estén en
          el mismo sitio que luego en la casa. */}
      <div className="animate-hatch-eggshell pointer-events-none absolute bottom-0 left-1/2 z-20 -ml-20 h-40 w-40">
        <EggshellBits species={species} timeOfDay="night" />
      </div>

      {/* La criatura, de pie donde estaba la fogata: primero blanca y luego con sus colores */}
      <div className="pointer-events-none absolute bottom-0 left-1/2 z-30 -ml-20 h-40 w-40">
        <div className="animate-hatch-creature relative h-full w-full">
          <div className="animate-hatch-smile-out h-full w-full">
            <Creature
              species={species}
              mood={NEWBORN_MOOD}
              timeOfDay="night"
              className="h-full w-full"
            />
          </div>
          <div
            aria-hidden="true"
            className="animate-hatch-smile-in absolute inset-0"
          >
            <Creature
              species={species}
              mood={SMILING_MOOD}
              timeOfDay="night"
              className="h-full w-full"
            />
          </div>
          <div
            aria-hidden="true"
            className="animate-hatch-creature-white absolute inset-0 brightness-0 invert drop-shadow-[0_0_10px_#bfe9ff]"
          >
            <Creature
              species={species}
              mood={NEWBORN_MOOD}
              timeOfDay="night"
              className="h-full w-full"
              animated={false}
            />
          </div>
        </div>
      </div>

      {/* Chispas: salen del centro del huevo */}
      {SPARKS.map((spark, index) => (
        <span
          key={index}
          aria-hidden="true"
          data-spark={spark.kind}
          className="animate-hatch-spark pointer-events-none absolute left-1/2 z-40 -ml-1 size-2 rounded-full"
          style={
            {
              bottom: `${EGG_CENTER_PX - 4 + (spark.kind === 'blue' ? -60 + (index % 4) * 30 : 0)}px`,
              backgroundColor: spark.color,
              boxShadow: `0 0 6px ${spark.color}`,
              '--spark-x': `${spark.x}px`,
              '--spark-y': `${spark.y}px`,
              '--spark-delay': `${spark.delay}s`,
              '--spark-duration': `${spark.duration}s`,
            } as CSSProperties
          }
        />
      ))}

      {/* Destello que cubre la pantalla un instante */}
      <div
        aria-hidden="true"
        className="animate-hatch-flash pointer-events-none fixed inset-0 z-50 bg-white opacity-0"
      />
    </div>
  )
}
