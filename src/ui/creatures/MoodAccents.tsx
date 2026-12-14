import type { Mood } from '../../game/types.ts'

export interface MoodAccentsProps {
  mood: Mood
  animated: boolean
}

/**
 * Pequeños acentos visuales superpuestos en las esquinas según el ánimo
 * para reforzar la animación sin tapar el sprite de la criatura.
 */
export function MoodAccents({ mood, animated }: MoodAccentsProps) {
  if (mood === 'happy') {
    const twinkleClass = animated ? 'animate-anime-twinkle' : undefined
    return (
      <svg
        viewBox="0 0 128 128"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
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
    return (
      <svg
        viewBox="0 0 128 128"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <g className={zzzClass}>
          <path
            d="M 90 24 L 98 24 L 90 33 L 98 33"
            fill="none"
            stroke="#5b7ce6"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 102 10 L 113 10 L 102 21 L 113 21"
            fill="none"
            stroke="#7b99f5"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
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
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <g className={floatClass}>
          <path
            d="M 100 30 C 97 25, 104 21, 101 15"
            fill="none"
            stroke="#8a6c42"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M 109 33 C 106 28, 113 23, 110 17"
            fill="none"
            stroke="#75944a"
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
        className="pointer-events-none absolute inset-0 h-full w-full"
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
