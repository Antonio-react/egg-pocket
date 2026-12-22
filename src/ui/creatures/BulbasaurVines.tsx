import type { TimeOfDay } from '../../game/types.ts'

export interface BulbasaurVineLayerProps {
  paths: readonly string[]
  /** Progreso de crecimiento de este tramo (0 = oculto, 1 = completo). */
  segmentProgress: number
  timeOfDay?: TimeOfDay
  layer: 'back' | 'front'
}

/**
 * Dibuja los dos látigos cepa en estilo anime (contorno oscuro, verde cepa y brillo)
 * usando los mismos tramos traseros o delanteros según `layer`.
 */
export function BulbasaurVineLayer({
  paths,
  segmentProgress,
  timeOfDay = 'day',
  layer,
}: BulbasaurVineLayerProps) {
  const clamped = Math.max(0, Math.min(1, segmentProgress))
  if (clamped <= 0) return null

  const dashOffset = 1 - clamped
  const isNight = timeOfDay === 'night'
  const nightFilterClass = isNight ? 'brightness-[0.82] saturate-[0.92]' : ''

  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      data-layer={
        layer === 'back' ? 'bulbasaur-vines-back' : 'bulbasaur-vines-front'
      }
      className={`pointer-events-none absolute inset-0 h-full w-full overflow-visible ${
        layer === 'back' ? 'z-0' : 'z-20'
      } ${nightFilterClass}`.trim()}
    >
      {paths.map((d, index) => (
        <g key={index}>
          <path
            d={d}
            pathLength={1}
            fill="none"
            stroke="#243b19"
            strokeWidth={4.2}
            strokeLinecap="round"
            strokeDasharray={1}
            strokeDashoffset={dashOffset}
          />
          <path
            d={d}
            pathLength={1}
            fill="none"
            stroke="#4d8f30"
            strokeWidth={2.7}
            strokeLinecap="round"
            strokeDasharray={1}
            strokeDashoffset={dashOffset}
          />
          <path
            d={d}
            pathLength={1}
            fill="none"
            stroke="#82c456"
            strokeWidth={0.9}
            strokeLinecap="round"
            strokeDasharray={1}
            strokeDashoffset={dashOffset}
          />
        </g>
      ))}
    </svg>
  )
}
