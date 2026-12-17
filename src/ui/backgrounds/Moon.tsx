import { useId } from 'react'
import type { MoonPhase } from '../../game/types.ts'

export interface MoonProps {
  phase: MoonPhase
  className?: string
}

const RADIUS = 44
const CENTER = 50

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
 * Representa la luna con su fase astronómica y manchas lunares simplificadas a tres tonos.
 * Mapa lunar adaptado del mapa de la cara visible de la Luna de la NASA
 * (Lunar Reconnaissance Orbiter / NASA Scientific Visualization Studio).
 */
export function Moon({ phase, className = 'w-14 h-14' }: MoonProps) {
  const rawId = useId()
  const safeId = rawId.replace(/:/g, '')
  const discClipId = `moon-disc-${safeId}`
  const litClipId = `moon-lit-${safeId}`
  const litPath = buildLitMoonPath(phase.phaseDeg)
  const glowOpacity = (phase.illuminationPercent / 100) * 0.45

  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label={`Luna: ${phase.label}`}
      data-moon-phase={phase.id}
      className={`select-none ${className}`.trim()}
    >
      <defs>
        <clipPath id={discClipId}>
          <circle cx={CENTER} cy={CENTER} r={RADIUS} />
        </clipPath>
        {litPath !== null && (
          <clipPath id={litClipId}>
            <path d={litPath} />
          </clipPath>
        )}
      </defs>

      {glowOpacity > 0.02 && (
        <circle
          cx={CENTER}
          cy={CENTER}
          r={49}
          fill="#fef3c7"
          opacity={glowOpacity.toFixed(2)}
        />
      )}

      {/* Cara en sombra (luz cenicienta con los mares lunares atenuados) */}
      <g clipPath={`url(#${discClipId})`}>
        <circle cx={CENTER} cy={CENTER} r={RADIUS} fill="#252c58" />
        <g fill="#1d234a">
          <path d="M 18 28 Q 34 18 47 29 Q 44 43 32 45 Q 19 44 18 28 Z" />
          <path d="M 52 24 Q 68 20 75 33 Q 69 44 55 41 Q 48 34 52 24 Z" />
          <path d="M 46 42 Q 62 39 74 49 Q 70 64 55 62 Q 44 56 46 42 Z" />
          <circle cx="30" cy="60" r="10" />
          <circle cx="66" cy="67" r="8" />
        </g>
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS - 0.5}
          fill="none"
          stroke="#46528c"
          strokeOpacity="0.45"
          strokeWidth="1"
        />
      </g>

      {/* Cara iluminada simplificada a tres tonos (#f7efc9, #ded29e, #bcae78) */}
      {litPath !== null && (
        <g clipPath={`url(#${litClipId})`}>
          {/* Tono 1 (claro): tierras altas lunares */}
          <circle cx={CENTER} cy={CENTER} r={RADIUS} fill="#f7efc9" />

          {/* Tono 2 (medio): mares lunares principales */}
          <g fill="#ded29e">
            <path d="M 14 27 Q 31 15 48 25 Q 48 41 34 48 Q 16 49 14 27 Z" />
            <path d="M 51 22 Q 70 17 79 31 Q 75 46 56 43 Q 46 35 51 22 Z" />
            <path d="M 45 43 Q 64 38 78 49 Q 75 68 57 65 Q 43 58 45 43 Z" />
            <path d="M 16 53 Q 33 50 40 64 Q 32 77 18 71 Q 12 63 16 53 Z" />
            <ellipse cx="69" cy="71" rx="10" ry="7" />
          </g>

          {/* Tono 3 (oscuro): cuencas profundas y cráteres visibles */}
          <g fill="#bcae78">
            <ellipse cx="33" cy="31" rx="9" ry="7" />
            <ellipse cx="62" cy="32" rx="7" ry="5" />
            <path d="M 52 48 Q 66 46 72 56 Q 63 63 52 57 Z" />
            <circle cx="27" cy="62" r="5" />
            <circle cx="43" cy="74" r="4" />
            <circle cx="71" cy="68" r="4.5" />
            <circle cx="58" cy="21" r="2.8" />
          </g>

          {/* Destellos breves de cráteres brillantes (Tycho / Aristarco) */}
          <g fill="#fcf8e3">
            <circle cx="46" cy="79" r="2.2" />
            <circle cx="23" cy="35" r="1.8" />
          </g>
        </g>
      )}
    </svg>
  )
}
