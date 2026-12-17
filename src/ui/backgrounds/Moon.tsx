import { useId } from 'react'
import type { MoonPhase } from '../../game/types.ts'
import { MOON_ASSETS } from './assets.ts'

export interface MoonProps {
  phase: MoonPhase
  className?: string
}

const RADIUS = 44
const CENTER = 50
const HALO_RADIUS = 160
/** [posición, opacidad]: baja cada vez más despacio para que el halo no tenga un borde visible. */
const HALO_STOPS: ReadonlyArray<readonly [number, number]> = [
  [0, 0.5],
  [0.27, 0.42],
  [0.36, 0.25],
  [0.48, 0.13],
  [0.62, 0.055],
  [0.8, 0.015],
  [1, 0],
]

function buildLitMoonPath(phaseDeg: number): string | null {
  const normalized = ((phaseDeg % 360) + 360) % 360
  if (normalized === 0) {
    return null
  }
  if (normalized === 180) {
    return `M ${CENTER} ${CENTER - RADIUS} A ${RADIUS} ${RADIUS} 0 1 1 ${CENTER} ${CENTER + RADIUS} A ${RADIUS} ${RADIUS} 0 1 1 ${CENTER} ${CENTER - RADIUS} Z`
  }

  const rad = (normalized * Math.PI) / 180
  const rx = Math.abs(Math.cos(rad)) * RADIUS
  const outerSweep = normalized < 180 ? 1 : 0
  const terminatorSweep =
    normalized < 180 ? (normalized < 90 ? 0 : 1) : normalized < 270 ? 0 : 1

  return [
    `M ${CENTER} ${CENTER - RADIUS}`,
    `A ${RADIUS} ${RADIUS} 0 0 ${outerSweep} ${CENTER} ${CENTER + RADIUS}`,
    `A ${rx.toFixed(2)} ${RADIUS} 0 0 ${terminatorSweep} ${CENTER} ${CENTER - RADIUS}`,
    'Z',
  ].join(' ')
}

/**
 * Representa la luna con su fase astronómica: la cara en sombra siempre, y encima la cara
 * iluminada recortada según la fase.
 * Dibujo adaptado del mapa de la cara visible de la Luna de la NASA
 * (Lunar Reconnaissance Orbiter / NASA Scientific Visualization Studio).
 */
export function Moon({ phase, className = 'w-14 h-14' }: MoonProps) {
  const rawId = useId()
  const safeId = rawId.replace(/:/g, '')
  const haloId = `moon-halo-${safeId}`
  const litClipId = `moon-lit-${safeId}`
  const litPath = buildLitMoonPath(phase.phaseDeg)
  const haloOpacity = phase.illuminationPercent / 100
  const disc = {
    x: CENTER - RADIUS,
    y: CENTER - RADIUS,
    width: RADIUS * 2,
    height: RADIUS * 2,
  }

  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label={`Luna: ${phase.label}`}
      data-moon-phase={phase.id}
      className={`overflow-visible select-none ${className}`.trim()}
    >
      <defs>
        <radialGradient id={haloId}>
          {HALO_STOPS.map(([offset, opacity]) => (
            <stop
              key={offset}
              offset={offset}
              stopColor="#fff3c4"
              stopOpacity={opacity}
            />
          ))}
        </radialGradient>
        {litPath !== null && (
          <clipPath id={litClipId}>
            <path d={litPath} />
          </clipPath>
        )}
      </defs>

      {haloOpacity > 0.02 && (
        <circle
          data-layer="moon-halo"
          cx={CENTER}
          cy={CENTER}
          r={HALO_RADIUS}
          fill={`url(#${haloId})`}
          opacity={haloOpacity.toFixed(2)}
        />
      )}

      <image href={MOON_ASSETS.shadow} {...disc} />
      {litPath !== null && (
        <image
          href={MOON_ASSETS.lit}
          {...disc}
          clipPath={`url(#${litClipId})`}
        />
      )}
    </svg>
  )
}
