import { useId } from 'react'
import type { Mood } from '../../../game/types.ts'
import type { CreatureSvgProps } from './BulbasaurSvg.tsx'

const OUTLINE = '#441a0d'

function CharmanderEyes({ mood }: { mood: Mood }) {
  const uid = useId()
  const irisId = `${uid}-char-iris`

  if (mood === 'happy') {
    return (
      <g>
        <path
          d="M 34 49 Q 39.5 40.5 45.5 48.5"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M 56.5 49 Q 62.5 40 69 48.5"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <ellipse
          cx="32"
          cy="56"
          rx="4.5"
          ry="2.5"
          fill="#ff7d8d"
          opacity="0.85"
        />
        <ellipse
          cx="70"
          cy="56"
          rx="5"
          ry="2.6"
          fill="#ff7d8d"
          opacity="0.85"
        />
      </g>
    )
  }

  if (mood === 'sleeping') {
    return (
      <g>
        <path
          d="M 35 48 Q 40 52 45 48"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M 57 48 Q 63 52 68 48"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <ellipse
          cx="32"
          cy="54.5"
          rx="4"
          ry="2.1"
          fill="#ff949e"
          opacity="0.65"
        />
        <ellipse
          cx="69"
          cy="54.5"
          rx="4.3"
          ry="2.2"
          fill="#ff949e"
          opacity="0.65"
        />
      </g>
    )
  }

  if (mood === 'dirty') {
    return (
      <g>
        <path
          d="M 34 44 L 44 48 L 34 52"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 69 44 L 59 48 L 69 52"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    )
  }

  const isSad = mood === 'sad'
  return (
    <g>
      <defs>
        <linearGradient id={irisId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#38a69e" />
          <stop offset="55%" stopColor="#1b6f75" />
          <stop offset="100%" stopColor="#0c3c45" />
        </linearGradient>
      </defs>

      {/* Ojo izquierdo */}
      <ellipse
        cx="39.5"
        cy="47.5"
        rx="4.8"
        ry="6.6"
        fill="#ffffff"
        stroke={OUTLINE}
        strokeWidth="2.4"
      />
      <ellipse cx="39.2" cy="48" rx="3.5" ry="5.1" fill={`url(#${irisId})`} />
      <ellipse cx="39.2" cy="48.5" rx="1.7" ry="2.6" fill="#072229" />
      <circle cx="38" cy="45" r="1.6" fill="#ffffff" />
      <circle cx="40.6" cy="50.6" r="0.8" fill="#ffffff" opacity="0.85" />

      {/* Ojo derecho */}
      <ellipse
        cx="62.5"
        cy="47.5"
        rx="6"
        ry="7"
        fill="#ffffff"
        stroke={OUTLINE}
        strokeWidth="2.4"
      />
      <ellipse cx="62" cy="48" rx="4.4" ry="5.5" fill={`url(#${irisId})`} />
      <ellipse cx="62" cy="48.5" rx="2.1" ry="2.8" fill="#072229" />
      <circle cx="60.2" cy="44.7" r="1.9" fill="#ffffff" />
      <circle cx="64.2" cy="50.8" r="1" fill="#ffffff" opacity="0.85" />

      {isSad ? (
        <>
          <path
            d="M 33 39 Q 38 38 43.5 35.5"
            fill="none"
            stroke={OUTLINE}
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <path
            d="M 56.5 35.5 Q 62 38 68.5 39"
            fill="none"
            stroke={OUTLINE}
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <path
            d="M 36.5 53.5 C 34 57.5, 34.5 61, 36.8 61.5 C 39.2 61, 39 57.5, 36.5 53.5 Z"
            fill="#6ed4ff"
            stroke="#2a79b5"
            strokeWidth="1.2"
          />
          <path
            d="M 57.5 53.5 Q 62.5 56 67 53.5"
            fill="none"
            stroke="#7be0ff"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <path
            d="M 35 38.5 Q 39.5 36.5 44 38.5"
            fill="none"
            stroke={OUTLINE}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M 57 38.5 Q 62.5 36.2 67.5 38.5"
            fill="none"
            stroke={OUTLINE}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}
    </g>
  )
}

function CharmanderMouth({ mood }: { mood: Mood }) {
  if (mood === 'happy') {
    return (
      <g>
        <path
          d="M 41 59 Q 51 61 60 59 Q 58 69 50.5 69 Q 43 69 41 59 Z"
          fill="#9e2a3b"
          stroke={OUTLINE}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M 45 65 Q 50.5 62.5 56 65 Q 53.5 68.5 50.5 68.5 Q 47.5 68.5 45 65 Z"
          fill="#ff758f"
        />
      </g>
    )
  }

  if (mood === 'sad') {
    return (
      <path
        d="M 43 63 Q 50.5 58 58 63"
        fill="none"
        stroke={OUTLINE}
        strokeWidth="2.3"
        strokeLinecap="round"
      />
    )
  }

  if (mood === 'dirty') {
    return (
      <path
        d="M 42 61.5 Q 46 59 50 61.5 Q 54 64 58 61"
        fill="none"
        stroke={OUTLINE}
        strokeWidth="2.3"
        strokeLinecap="round"
      />
    )
  }

  if (mood === 'sleeping') {
    return (
      <ellipse
        cx="50"
        cy="60"
        rx="2.9"
        ry="2.1"
        fill="#f2849e"
        stroke={OUTLINE}
        strokeWidth="1.9"
      />
    )
  }

  return (
    <path
      d="M 43 59.5 Q 50.5 64 58 59.5"
      fill="none"
      stroke={OUTLINE}
      strokeWidth="2.3"
      strokeLinecap="round"
    />
  )
}

function TailFlame({ mood }: { mood: Mood }) {
  const uid = useId()
  const outerGradId = `${uid}-tail-flame-outer`
  const scale =
    mood === 'happy'
      ? 1.18
      : mood === 'sad'
        ? 0.62
        : mood === 'sleeping'
          ? 0.72
          : 0.94

  return (
    <g transform={`translate(103, 52) scale(${scale})`}>
      <defs>
        <linearGradient id={outerGradId} x1="0.5" y1="1" x2="0.5" y2="0">
          <stop offset="0%" stopColor="#e83818" />
          <stop offset="65%" stopColor="#ff7b24" />
          <stop offset="100%" stopColor="#ffc83b" />
        </linearGradient>
      </defs>

      {/* Halo cálido suave */}
      <circle
        cx="0"
        cy="-11"
        r="14"
        fill="#ffb732"
        opacity={mood === 'sad' ? 0.16 : 0.28}
      />
      {/* Llama exterior */}
      <path
        d="M 0 2 C -9 0, -12 -10, -5 -18 C -3 -21, -2 -26, 1 -29 C 3 -23, 8 -21, 9 -14 C 11 -6, 7 1, 0 2 Z"
        fill={`url(#${outerGradId})`}
        stroke={OUTLINE}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Núcleo dorado-crema */}
      <path
        d="M 0 0 C -5 -1, -6 -8, -1 -14 C 0 -17, 1 -19, 2 -20 C 4 -15, 6 -12, 5 -6 C 5 -2, 2 0, 0 0 Z"
        fill="#fff394"
      />
      {mood === 'happy' && (
        <>
          <circle cx="-11" cy="-22" r="1.8" fill="#ffd94a" />
          <circle cx="11" cy="-20" r="1.6" fill="#ff8f3a" />
        </>
      )}
    </g>
  )
}

/** Ilustración SVG vectorial estilo anime de Charmander bebé. */
export function CharmanderSvg({ mood }: CreatureSvgProps) {
  const uid = useId()
  const skinGradId = `${uid}-char-skin`
  const bellyGradId = `${uid}-char-belly`
  const bodyOffsetY = mood === 'sleeping' ? 3 : 0

  return (
    <>
      <defs>
        <linearGradient id={skinGradId} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#ffac52" />
          <stop offset="55%" stopColor="#f57822" />
          <stop offset="100%" stopColor="#c94916" />
        </linearGradient>
        <linearGradient id={bellyGradId} x1="0.3" y1="0" x2="0.7" y2="1">
          <stop offset="0%" stopColor="#fff3b5" />
          <stop offset="100%" stopColor="#ecc465" />
        </linearGradient>
      </defs>

      {/* Sombra en el suelo */}
      <ellipse cx="56" cy="113" rx="34" ry="7" fill="#441a0d" opacity="0.14" />

      <g transform={`translate(0, ${bodyOffsetY})`}>
        {/* Cola curvada hacia la derecha */}
        <path
          d="M 67 90 C 86 92, 102 82, 105 60 C 106 53, 100 52, 97 59 C 94 74, 83 80, 68 79 Z"
          fill={`url(#${skinGradId})`}
          stroke={OUTLINE}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <TailFlame mood={mood} />

        {/* Pata derecha */}
        <path
          d="M 60 95 L 60 107 Q 66 111 73 107 L 72 93 Z"
          fill="#db571c"
          stroke={OUTLINE}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M 62 108 L 63.5 111 L 65.5 108 Z M 67.5 108 L 69.5 111 L 71 108 Z"
          fill="#ffffff"
        />

        {/* Pata izquierda */}
        <path
          d="M 38 95 L 36 107 Q 42 111 49 107 L 50 94 Z"
          fill={`url(#${skinGradId})`}
          stroke={OUTLINE}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path
          d="M 37.5 108 L 39.5 111 L 41.5 108 Z M 43.5 108 L 45.5 111 L 47 108 Z"
          fill="#ffffff"
        />

        {/* Brazo derecho (atrás) */}
        {mood === 'happy' ? (
          <path
            d="M 69 72 Q 82 61 81 55 Q 78 52 72 60 L 66 67 Z"
            fill="#e4621e"
            stroke={OUTLINE}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M 68 72 Q 79 75 79 81 Q 75 84 68 80 Z"
            fill="#e4621e"
            stroke={OUTLINE}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}

        {/* Torso redondeado */}
        <path
          d="M 35 66 C 35 58, 69 58, 70 68 C 74 84, 70 98, 53 99 C 37 99, 32 85, 35 66 Z"
          fill={`url(#${skinGradId})`}
          stroke={OUTLINE}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        {/* Barriga crema en gota */}
        <path
          d="M 41 68 C 44 65, 59 65, 62 70 C 64 82, 61 95, 51 95 C 41 95, 38 83, 41 68 Z"
          fill={`url(#${bellyGradId})`}
          stroke="#c99c43"
          strokeWidth="1.6"
        />

        {/* Brazo izquierdo (adelante) */}
        {mood === 'happy' ? (
          <path
            d="M 37 72 Q 23 61 24 55 Q 27 52 33 60 L 39 67 Z"
            fill={`url(#${skinGradId})`}
            stroke={OUTLINE}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        ) : mood === 'sad' ? (
          <path
            d="M 37 73 Q 29 82 32 87 Q 36 88 39 81 Z"
            fill={`url(#${skinGradId})`}
            stroke={OUTLINE}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M 37 72 Q 25 76 26 82 Q 30 85 38 80 Z"
            fill={`url(#${skinGradId})`}
            stroke={OUTLINE}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}

        {/* Cabeza redonda chibi anime */}
        <path
          d="M 28 48 C 28 31, 39 22, 53 23 C 68 24, 77 35, 76 49 C 75 62, 64 69, 50 69 C 35 69, 28 60, 28 48 Z"
          fill={`url(#${skinGradId})`}
          stroke={OUTLINE}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        {/* Brillo cel-shading en la cabeza */}
        <ellipse
          cx="49"
          cy="30"
          rx="11.5"
          ry="4"
          fill="#ffd08a"
          opacity="0.65"
        />

        <CharmanderEyes mood={mood} />
        <CharmanderMouth mood={mood} />

        {/* Manchas de barro/hollín si está sucio */}
        {mood === 'dirty' && (
          <g>
            <path
              d="M 41 31 C 46 28, 52 31, 49 36 C 45 38, 39 35, 41 31 Z"
              fill="#6e482b"
              stroke="#442916"
              strokeWidth="1.5"
            />
            <path
              d="M 47 77 C 52 75, 57 79, 54 84 C 49 86, 45 81, 47 77 Z"
              fill="#6e482b"
              stroke="#442916"
              strokeWidth="1.5"
            />
            <circle
              cx="88"
              cy="81"
              r="3.4"
              fill="#6e482b"
              stroke="#442916"
              strokeWidth="1.3"
            />
            <circle cx="67" cy="57" r="2.7" fill="#59381f" />
          </g>
        )}
      </g>
    </>
  )
}
