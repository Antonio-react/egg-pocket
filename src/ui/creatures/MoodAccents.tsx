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
 * Pequeños acentos visuales superpuestos alrededor de la criatura según el ánimo.
 * Usa `overflow-visible` para que las ondas de olor y las `Zzz` puedan elevarse por encima del sprite sin cortarse.
 */
export function MoodAccents({ species, mood, animated }: MoodAccentsProps) {
  if (mood === 'happy') {
    const twinkleClass = animated ? 'animate-anime-twinkle' : undefined
    return (
      <svg
        viewBox="0 0 128 128"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      >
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
      </svg>
    )
  }

  if (mood === 'sleeping') {
    const zzzClass = animated ? 'animate-anime-zzz' : undefined
    const origin = SLEEPING_ZZZ_ORIGIN[species]
    return (
      <svg
        viewBox="0 0 128 128"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      >
        {/* Tres zzz crecientes colocadas según la silueta dormida de cada especie */}
        <g transform={`translate(${origin.x} ${origin.y})`}>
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
      </svg>
    )
  }

  if (mood === 'dirty') {
    const floatClass = animated ? 'animate-anime-float' : undefined
    return (
      <svg
        viewBox="0 0 128 128"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      >
        {/* Ondas de olor violeta de alto contraste por encima del bulbo */}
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
      </svg>
    )
  }

  if (mood === 'sad') {
    const dripClass = animated ? 'animate-anime-drip' : undefined
    return (
      <svg
        viewBox="0 0 128 128"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      >
        <path
          className={dripClass}
          d="M 16 62 C 12.5 68, 12 72.5, 16 74 C 20 72.5, 19.5 68, 16 62 Z"
          fill="#70d6ff"
          stroke="#2d7fb8"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    )
  }

  return null
}
