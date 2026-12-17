import type { Mood, SpeciesId } from '../../game/types.ts'
import { HungryBubble } from './HungryBubble.tsx'

export interface MoodAccentsProps {
  species: SpeciesId
  mood: Mood
  animated: boolean
}

const SLEEPING_ZZZ_ORIGIN: Readonly<
  Record<SpeciesId, { readonly x: number; readonly y: number }>
> = {
  bulbasaur: { x: 16, y: 31 },
  charmander: { x: 48, y: 39 },
  squirtle: { x: 48, y: 50 },
}

/**
 * Pequeños acentos visuales superpuestos alrededor de la criatura según su ánimo compuesto:
 * destellos de alegría, `Zzz` y bocadillo con manzana (saciedad < 25). La tristeza y la
 * suciedad no llevan acento: ya se ven en el dibujo.
 * Usa `overflow-visible` para no cortar los elementos flotantes.
 */
export function MoodAccents({ species, mood, animated }: MoodAccentsProps) {
  const showSparkles = !mood.sleeping && mood.base === 'happy'
  const showZzz = mood.sleeping && !mood.peeking
  const showHungry = mood.hungry

  if (!showSparkles && !showZzz && !showHungry) {
    return null
  }

  const twinkleClass = animated ? 'animate-anime-twinkle' : undefined
  const zzzClass = animated ? 'animate-anime-zzz' : undefined
  const origin = SLEEPING_ZZZ_ORIGIN[species]

  return (
    <>
      <svg
        viewBox="0 0 128 128"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      >
        {showSparkles && (
          <g data-accent="happy">
            <path
              className={twinkleClass}
              d="M 106 16 Q 107.5 22 114 23.5 Q 107.5 25 106 31 Q 104.5 25 98 23.5 Q 104.5 22 106 16 Z"
              fill="#ffd95a"
              stroke="#e59a16"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <path
              className={twinkleClass}
              d="M 18 22 Q 19 26 23 27 Q 19 28 18 32 Q 17 28 13 27 Q 17 26 18 22 Z"
              fill="#ff8fab"
              stroke="#d9587a"
              strokeWidth="1"
              strokeLinejoin="round"
            />
          </g>
        )}

        {showZzz && (
          <g
            data-accent="sleeping"
            transform={`translate(${origin.x} ${origin.y})`}
          >
            <g className={zzzClass}>
              <path
                d="M 0 -6 L 6 -6 L 0 0 L 6 0"
                fill="none"
                stroke="#93abff"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M 8 -18 L 16 -18 L 8 -10 L 16 -10"
                fill="none"
                stroke="#9eb3ff"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M 18 -33 L 29 -33 L 18 -22 L 29 -22"
                fill="none"
                stroke="#a9bcff"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </g>
        )}
      </svg>
      {showHungry && (
        <HungryBubble
          species={species}
          curled={mood.sleeping}
          animated={animated}
        />
      )}
    </>
  )
}
