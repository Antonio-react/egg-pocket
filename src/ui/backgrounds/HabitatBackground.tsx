import type { ReactNode } from 'react'
import { getMoonPhase, getMoonPhaseById } from '../../game/moon.ts'
import type {
  MoonPhase,
  SpeciesId,
  TimeOfDay,
  Timestamp,
} from '../../game/types.ts'
import {
  GROUND_COLORS,
  SKY_COLORS,
  getBackgroundAsset,
  getLavaOverlayAsset,
} from './assets.ts'
import { Moon } from './Moon.tsx'
import { MoonReflection } from './MoonReflection.tsx'

export interface HabitatBackgroundProps {
  species: SpeciesId
  timeOfDay: TimeOfDay
  moonPhase?: MoonPhase
  now?: Timestamp
  animated?: boolean
  className?: string
  children?: ReactNode
  /**
   * Lo que va debajo del dibujo (cuadros de texto, botones), sobre más suelo. Así su
   * alto no mueve el paisaje: el dibujo se apoya encima y el hueco se rellena de suelo.
   */
  ground?: ReactNode
}

/** El final del tinte de cada momento, para que el suelo añadido empalme con el dibujo. */
const GROUND_TINT_COLOR: Readonly<Record<TimeOfDay, string | null>> = {
  day: null,
  afternoon: 'rgba(120,70,115,0.22)',
  night: 'rgba(14,17,42,0.62)',
}

const IMAGE_FILTER_CLASS: Readonly<Record<TimeOfDay, string>> = {
  day: '',
  afternoon:
    'brightness-[0.88] saturate-[1.12] sepia-[0.18] hue-rotate-[-10deg]',
  night: 'brightness-[0.34] saturate-[0.75] contrast-[1.12] hue-rotate-[12deg]',
}

const TINT_OVERLAY_CLASS: Readonly<Record<TimeOfDay, string | null>> = {
  day: null,
  afternoon:
    'bg-[linear-gradient(180deg,rgba(125,95,180,0.28)_0%,rgba(244,143,108,0.28)_48%,rgba(120,70,115,0.22)_100%)]',
  night:
    'bg-[linear-gradient(180deg,rgba(12,18,52,0.72)_0%,rgba(24,33,82,0.52)_55%,rgba(14,17,42,0.62)_100%)]',
}

/** Estrellas discretas en la franja superior del cielo nocturno. */
const NIGHT_STARS: ReadonlyArray<{
  readonly left: number
  readonly top: number
  readonly sizeClass: string
  readonly delayMs: number
}> = [
  { left: 7, top: 10, sizeClass: 'size-1', delayMs: 0 },
  { left: 16, top: 26, sizeClass: 'size-0.5', delayMs: 400 },
  { left: 24, top: 8, sizeClass: 'size-1', delayMs: 900 },
  { left: 33, top: 19, sizeClass: 'size-0.5', delayMs: 1400 },
  { left: 42, top: 12, sizeClass: 'size-1', delayMs: 300 },
  { left: 50, top: 30, sizeClass: 'size-0.5', delayMs: 1100 },
  { left: 57, top: 7, sizeClass: 'size-1', delayMs: 700 },
  { left: 65, top: 21, sizeClass: 'size-0.5', delayMs: 1600 },
  { left: 71, top: 11, sizeClass: 'size-1', delayMs: 200 },
  { left: 12, top: 36, sizeClass: 'size-0.5', delayMs: 1200 },
  { left: 38, top: 35, sizeClass: 'size-1', delayMs: 600 },
  { left: 61, top: 34, sizeClass: 'size-0.5', delayMs: 1500 },
  { left: 93, top: 24, sizeClass: 'size-0.5', delayMs: 800 },
]

/**
 * El paisaje ocupa todo el ancho y se apoya abajo. En una pantalla más alta que el dibujo
 * (app instalada) no se recortan los lados: el hueco de arriba se rellena con cielo.
 */
const LANDSCAPE_CLASS =
  'pointer-events-none absolute inset-x-0 bottom-0 h-auto w-full select-none'

/**
 * Fondo del hábitat de cada criatura con tinte automático de día, tarde y noche,
 * capa luminosa de lava para Charmander, cielo estrellado y luna según fase real.
 */
export function HabitatBackground({
  species,
  timeOfDay,
  moonPhase,
  now,
  animated = true,
  className = '',
  children,
  ground,
}: HabitatBackgroundProps) {
  const backgroundAsset = getBackgroundAsset(species)
  const lavaAsset = getLavaOverlayAsset(species)
  const tintClass = TINT_OVERLAY_CLASS[timeOfDay]
  const resolvedMoonPhase =
    moonPhase ??
    (now !== undefined ? getMoonPhase(now) : getMoonPhaseById('full'))

  const lavaClass =
    timeOfDay === 'night'
      ? animated
        ? 'animate-lava-glow'
        : 'brightness-115 drop-shadow-[0_0_10px_rgba(255,130,30,0.75)]'
      : timeOfDay === 'afternoon'
        ? 'brightness-110 saturate-115'
        : 'opacity-95'

  const scene = (
    <div
      data-species={ground === undefined ? species : undefined}
      data-time-of-day={ground === undefined ? timeOfDay : undefined}
      className={`relative overflow-hidden ${
        ground === undefined ? className : 'min-h-0 flex-1'
      }`.trim()}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${IMAGE_FILTER_CLASS[timeOfDay]}`.trim()}
        style={{ backgroundColor: SKY_COLORS[species] }}
      >
        <img
          src={backgroundAsset}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          className={LANDSCAPE_CLASS}
        />
      </div>

      {tintClass !== null && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${tintClass}`}
        />
      )}

      {lavaAsset !== null && (
        <img
          src={lavaAsset}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          className={`${LANDSCAPE_CLASS} ${lavaClass}`}
        />
      )}

      {timeOfDay === 'night' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
          >
            {NIGHT_STARS.map((star) => (
              <span
                key={`${star.left}-${star.top}`}
                className={`absolute rounded-full bg-[#fdf6dc] ${star.sizeClass} ${
                  animated ? 'animate-star-twinkle' : ''
                }`.trim()}
                style={{
                  left: `${star.left}%`,
                  top: `${star.top}%`,
                  animationDelay: animated ? `${star.delayMs}ms` : undefined,
                }}
              />
            ))}
          </div>

          {species === 'squirtle' && (
            <MoonReflection phase={resolvedMoonPhase} animated={animated} />
          )}

          <div
            data-testid="moon-slot"
            className="pointer-events-none absolute top-[calc(8%+env(safe-area-inset-top))] right-[8%]"
          >
            <Moon phase={resolvedMoonPhase} className="h-12 w-12" />
          </div>
        </>
      )}

      <div className="relative z-10 h-full w-full">{children}</div>
    </div>
  )

  if (ground === undefined) return scene

  const groundTint = GROUND_TINT_COLOR[timeOfDay]

  return (
    <div
      data-species={species}
      data-time-of-day={timeOfDay}
      className={`flex flex-col ${className}`.trim()}
    >
      {scene}
      <div className="relative shrink-0">
        {/* El mismo filtro y el mismo tinte que el dibujo, para que no se note la unión. */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${IMAGE_FILTER_CLASS[timeOfDay]}`.trim()}
          style={{ backgroundColor: GROUND_COLORS[species] }}
        />
        {groundTint !== null && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ backgroundColor: groundTint }}
          />
        )}
        <div className="relative z-10">{ground}</div>
      </div>
    </div>
  )
}
