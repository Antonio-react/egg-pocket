import type { Mood, SpeciesId } from '../../game/types.ts'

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
 * destellos de alegría, `Zzz`, ondas de olor, gota azul (felicidad < 25) y bocadillo con
 * manzana (saciedad < 25). Usa `overflow-visible` para no cortar los elementos flotantes.
 */
export function MoodAccents({ species, mood, animated }: MoodAccentsProps) {
  const showSparkles = !mood.sleeping && mood.base === 'happy'
  const showZzz = mood.sleeping && !mood.peeking
  const showDirty = mood.dirty
  const showUnhappy = mood.unhappy
  const showHungry = mood.hungry

  if (!showSparkles && !showZzz && !showDirty && !showUnhappy && !showHungry) {
    return null
  }

  const twinkleClass = animated ? 'animate-anime-twinkle' : undefined
  const zzzClass = animated ? 'animate-anime-zzz' : undefined
  const floatClass = animated ? 'animate-anime-float' : undefined
  const dripClass = animated ? 'animate-anime-drip' : undefined
  const origin = SLEEPING_ZZZ_ORIGIN[species]

  return (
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
              stroke="#5b7ce6"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 8 -18 L 16 -18 L 8 -10 L 16 -10"
              fill="none"
              stroke="#6b8bf0"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 18 -33 L 29 -33 L 18 -22 L 29 -22"
              fill="none"
              stroke="#7b99f5"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </g>
      )}

      {showDirty && (
        <g
          data-accent="dirty"
          transform={mood.sleeping ? 'translate(0 30)' : undefined}
        >
          <g className={floatClass}>
            <path
              d="M 89 6 C 85 1, 93 -4, 89 -10"
              fill="none"
              stroke="#7e22ce"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M 99 8 C 95 3, 103 -3, 99 -9"
              fill="none"
              stroke="#a855f7"
              strokeWidth="2.3"
              strokeLinecap="round"
            />
            <path
              d="M 108 5 C 105 0, 112 -5, 108 -11"
              fill="none"
              stroke="#7e22ce"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </g>
        </g>
      )}

      {showUnhappy && (
        <g
          data-accent="unhappy"
          transform={mood.sleeping ? 'translate(0 18)' : undefined}
        >
          <path
            className={dripClass}
            d="M 16 62 C 12.5 68, 12 72.5, 16 74 C 20 72.5, 19.5 68, 16 62 Z"
            fill="#70d6ff"
            stroke="#2d7fb8"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </g>
      )}

      {showHungry && (
        <g
          data-accent="hungry"
          transform={mood.sleeping ? 'translate(2 34)' : 'translate(4 -8)'}
        >
          <g className={floatClass}>
            {/* Bocadillo apuntando hacia la criatura */}
            <path
              d="M 6 0 H 28 Q 34 0 34 6 V 22 Q 34 28 28 28 H 22 L 26 34 L 16 28 H 6 Q 0 28 0 22 V 6 Q 0 0 6 0 Z"
              fill="#fcf8e8"
              stroke="#23263b"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {/* Manzana roja con hoja verde */}
            <path
              d="M 17 8 V 5"
              fill="none"
              stroke="#7c4a21"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M 17 7 Q 22 4 24 7 Q 21 10 17 8 Z"
              fill="#4aa83b"
              stroke="#2f7d28"
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
            <path
              d="M 17 10 C 12.5 8.5, 9 11.5, 9.5 16.5 C 10 21, 13.5 23.5, 17 22.5 C 20.5 23.5, 24 21, 24.5 16.5 C 25 11.5, 21.5 8.5, 17 10 Z"
              fill="#dc3545"
              stroke="#23263b"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <ellipse cx="13.5" cy="14" rx="1.6" ry="2.5" fill="#ff9ca4" />
          </g>
        </g>
      )}
    </svg>
  )
}
