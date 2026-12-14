import type { Mood } from '../../../game/types.ts'

export interface MoodAccentsSvgProps {
  mood: Mood
  animated: boolean
}

/** Acentos vectoriales estilo anime alrededor de la criatura según su estado de ánimo. */
export function MoodAccentsSvg({ mood, animated }: MoodAccentsSvgProps) {
  if (mood === 'happy') {
    const twinkleClass = animated ? 'animate-anime-twinkle' : undefined
    return (
      <g aria-hidden="true">
        {/* Destello anime grande de 4 puntas */}
        <path
          className={twinkleClass}
          d="M 103 18 Q 104.5 24 111 25.5 Q 104.5 27 103 33 Q 101.5 27 95 25.5 Q 101.5 24 103 18 Z"
          fill="#ffd95a"
          stroke="#e59a16"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Destello rosa pequeño */}
        <path
          className={twinkleClass}
          d="M 20 26 Q 21 30 25 31 Q 21 32 20 36 Q 19 32 15 31 Q 19 30 20 26 Z"
          fill="#ff8fab"
          stroke="#d9587a"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        {/* Estrellita dorada secundaria */}
        <circle
          className={twinkleClass}
          cx="111"
          cy="41"
          r="2.4"
          fill="#ffe580"
        />
      </g>
    )
  }

  if (mood === 'sleeping') {
    const zzzClass = animated ? 'animate-anime-zzz' : undefined
    const bubbleClass = animated ? 'animate-sleep-bubble' : undefined
    return (
      <g aria-hidden="true">
        {/* Burbuja translúcida anime de sueño */}
        <g className={bubbleClass}>
          <circle
            cx="23"
            cy="77"
            r="6.2"
            fill="#dff3ff"
            fillOpacity="0.82"
            stroke="#73a9d8"
            strokeWidth="1.5"
          />
          <circle cx="21" cy="75" r="1.8" fill="#ffffff" fillOpacity="0.9" />
        </g>
        {/* Zzz flotantes con trazo suave */}
        <g className={zzzClass}>
          <path
            d="M 88 28 L 96 28 L 88 37 L 96 37"
            fill="none"
            stroke="#5b7ce6"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 100 14 L 111 14 L 100 25 L 111 25"
            fill="none"
            stroke="#7b99f5"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </g>
    )
  }

  if (mood === 'dirty') {
    const floatClass = animated ? 'animate-anime-float' : undefined
    return (
      <g aria-hidden="true" className={floatClass}>
        {/* Ondas cómica anime de mal olor */}
        <path
          d="M 98 34 C 95 29, 102 25, 99 19"
          fill="none"
          stroke="#8a6c42"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M 107 37 C 104 32, 111 27, 108 21"
          fill="none"
          stroke="#75944a"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Gotita anime de incomodidad */}
        <path
          d="M 19 42 C 16 47, 15 51, 19 52.5 C 23 51, 22 47, 19 42 Z"
          fill="#bce8ff"
          stroke="#468bb8"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </g>
    )
  }

  if (mood === 'sad') {
    const dripClass = animated ? 'animate-anime-drip' : undefined
    return (
      <g aria-hidden="true">
        {/* Gota azul suave cayendo */}
        <path
          className={dripClass}
          d="M 18 68 C 14.5 74, 14 78.5, 18 80 C 22 78.5, 21.5 74, 18 68 Z"
          fill="#70d6ff"
          stroke="#2d7fb8"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </g>
    )
  }

  return null
}
