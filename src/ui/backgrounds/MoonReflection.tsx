import { useId } from 'react'
import type { MoonPhase } from '../../game/types.ts'

export interface MoonReflectionProps {
  phase: MoonPhase
  animated?: boolean
}

/** Agua del lago, en % de `squirtle-day.webp`: del horizonte a la orilla. */
const WATER_CLIP =
  'polygon(0% 59.6%, 100% 59.6%, 100% 76.8%, 91% 75.2%, 83% 74.1%, 65% 72.4%, 45% 71.8%, 26% 72.4%, 0% 76%)'

/** Brillos del agua: se ensanchan y se separan al acercarse a la orilla. */
const GLINTS: ReadonlyArray<{
  readonly x: number
  readonly y: number
  readonly halfWidth: number
  readonly delayMs: number
}> = [
  { x: 1, y: 5, halfWidth: 13, delayMs: 0 },
  { x: -4, y: 12, halfWidth: 21, delayMs: -900 },
  { x: 6, y: 20, halfWidth: 17, delayMs: -2100 },
  { x: -2, y: 29, halfWidth: 29, delayMs: -400 },
  { x: 9, y: 38, halfWidth: 20, delayMs: -1600 },
  { x: -7, y: 48, halfWidth: 32, delayMs: -2600 },
  { x: 12, y: 59, halfWidth: 24, delayMs: -1200 },
  { x: -5, y: 70, halfWidth: 40, delayMs: -300 },
  { x: 22, y: 80, halfWidth: 18, delayMs: -1900 },
  { x: -14, y: 91, halfWidth: 30, delayMs: -700 },
  { x: 10, y: 103, halfWidth: 44, delayMs: -2300 },
  { x: -26, y: 115, halfWidth: 20, delayMs: -1400 },
  { x: 4, y: 128, halfWidth: 38, delayMs: -500 },
]

/**
 * Reflejo de la luna en el lago de Squirtle, con el mismo encuadre que el paisaje (3:4,
 * apoyado abajo). Queda justo debajo de la luna y brilla más cuanto más iluminada está;
 * con luna nueva no hay reflejo.
 */
export function MoonReflection({
  phase,
  animated = true,
}: MoonReflectionProps) {
  const glowId = `moon-water-${useId().replace(/:/g, '')}`

  if (phase.illuminationPercent < 3) {
    return null
  }

  return (
    <div
      aria-hidden="true"
      data-testid="moon-reflection"
      className="pointer-events-none absolute inset-x-0 bottom-0 aspect-3/4"
      style={{
        clipPath: WATER_CLIP,
        opacity: 0.3 + (phase.illuminationPercent / 100) * 0.6,
      }}
    >
      {/* Centro de la luna: a un 8 % del borde derecho más la mitad de su ancho (24 px) */}
      <svg
        viewBox="-100 0 200 160"
        className="absolute top-[59.4%] left-[calc(92%-24px)] w-[26%] -translate-x-1/2 overflow-visible blur-[0.5px]"
      >
        <defs>
          <radialGradient id={glowId}>
            <stop stopColor="#fff3c4" stopOpacity="0.34" />
            <stop offset="1" stopColor="#fff3c4" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Claridad difusa sobre el agua, debajo de los brillos */}
        <ellipse cx="0" cy="50" rx="75" ry="100" fill={`url(#${glowId})`} />
        {GLINTS.map((glint) => (
          <ellipse
            key={glint.y}
            cx={glint.x}
            cy={glint.y}
            rx={glint.halfWidth}
            ry={1.3 + glint.y / 70}
            fill="#fff3c4"
            className={animated ? 'animate-moon-glint' : undefined}
            style={
              animated
                ? { animationDelay: `${glint.delayMs}ms` }
                : { opacity: 0.6 }
            }
          />
        ))}
      </svg>
    </div>
  )
}
