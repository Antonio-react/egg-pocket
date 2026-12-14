import { useId } from 'react'
import type { Mood } from '../../../game/types.ts'

export interface CreatureSvgProps {
  mood: Mood
}

const OUTLINE = '#18362e'

function BulbasaurEyes({ mood }: { mood: Mood }) {
  const uid = useId()
  const irisId = `${uid}-bulba-iris`

  if (mood === 'happy') {
    return (
      <g>
        {/* Ojos en arco felices ^ ^ */}
        <path
          d="M 29 66 Q 34 57 40 65"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M 52 66 Q 58 56 65 65"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Mejillas sonrosadas anime */}
        <ellipse
          cx="26"
          cy="73"
          rx="4.5"
          ry="2.6"
          fill="#ff8fa3"
          opacity="0.85"
        />
        <ellipse
          cx="68"
          cy="73"
          rx="5.2"
          ry="2.8"
          fill="#ff8fa3"
          opacity="0.85"
        />
        <path
          d="M 24.5 73.5 L 26.5 71.5 M 27.5 73.5 L 29.5 71.5 M 66 73.5 L 68 71.5 M 69 73.5 L 71 71.5"
          stroke="#ff5c7c"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </g>
    )
  }

  if (mood === 'sleeping') {
    return (
      <g>
        {/* Párpados cerrados en paz */}
        <path
          d="M 29 65 Q 35 69 40 65"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M 52 65 Q 59 69 65 65"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <ellipse
          cx="26"
          cy="72"
          rx="4"
          ry="2.2"
          fill="#ff9eb0"
          opacity="0.65"
        />
        <ellipse
          cx="67"
          cy="72"
          rx="4.5"
          ry="2.4"
          fill="#ff9eb0"
          opacity="0.65"
        />
      </g>
    )
  }

  if (mood === 'dirty') {
    return (
      <g>
        {/* Ojos apretados > < incómodos */}
        <path
          d="M 29 61 L 38 65 L 29 69"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 65 61 L 55 65 L 65 69"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    )
  }

  // Ojos anime carmesí detallados para 'normal' y 'sad'
  const isSad = mood === 'sad'
  return (
    <g>
      <defs>
        <linearGradient id={irisId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f25764" />
          <stop offset="55%" stopColor="#cc263a" />
          <stop offset="100%" stopColor="#851324" />
        </linearGradient>
      </defs>

      {/* Ojo izquierdo (más escorzado por la perspectiva 3/4) */}
      <ellipse
        cx="33.5"
        cy="65.5"
        rx="5.2"
        ry="7"
        fill="#ffffff"
        stroke={OUTLINE}
        strokeWidth="2.4"
      />
      <ellipse cx="33.2" cy="66" rx="3.8" ry="5.5" fill={`url(#${irisId})`} />
      <ellipse cx="33.2" cy="66.5" rx="1.9" ry="2.8" fill="#2b0c12" />
      <circle cx="31.8" cy="62.8" r="1.7" fill="#ffffff" />
      <circle cx="34.8" cy="68.8" r="0.9" fill="#ffffff" opacity="0.85" />

      {/* Ojo derecho (principal) */}
      <ellipse
        cx="58.5"
        cy="65.5"
        rx="6.6"
        ry="7.5"
        fill="#ffffff"
        stroke={OUTLINE}
        strokeWidth="2.4"
      />
      <ellipse cx="58" cy="66" rx="4.9" ry="5.9" fill={`url(#${irisId})`} />
      <ellipse cx="58" cy="66.5" rx="2.4" ry="3.1" fill="#2b0c12" />
      <circle cx="56" cy="62.4" r="2.1" fill="#ffffff" />
      <circle cx="60.4" cy="69" r="1.1" fill="#ffffff" opacity="0.85" />

      {isSad ? (
        <>
          {/* Cejas caídas de pena */}
          <path
            d="M 27 57 Q 32 56 38 53"
            fill="none"
            stroke={OUTLINE}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M 52 53 Q 58 56 66 57"
            fill="none"
            stroke={OUTLINE}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Brillo acuoso y lágrima */}
          <path
            d="M 30 71 Q 33.5 73.5 37 71"
            fill="none"
            stroke="#7be0ff"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M 53 71.5 Q 58.5 74.5 63.5 71.5"
            fill="none"
            stroke="#7be0ff"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M 31 73 C 28.5 77.5, 29 81, 31.5 81.5 C 34 81, 34 77.5, 31 73 Z"
            fill="#6ed4ff"
            stroke="#2a79b5"
            strokeWidth="1.2"
          />
        </>
      ) : (
        <>
          {/* Cejas suaves */}
          <path
            d="M 28.5 56 Q 33.5 54 38 56"
            fill="none"
            stroke={OUTLINE}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M 52.5 56 Q 58.5 53.5 64 56"
            fill="none"
            stroke={OUTLINE}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </>
      )}
    </g>
  )
}

function BulbasaurMouth({ mood }: { mood: Mood }) {
  if (mood === 'happy') {
    return (
      <g>
        <path
          d="M 35 77 Q 45 79 54 77 Q 52 88 44.5 88 Q 37 88 35 77 Z"
          fill="#9e2a45"
          stroke={OUTLINE}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M 39 84 Q 44.5 81 50 84 Q 47 87.5 44.5 87.5 Q 42 87.5 39 84 Z"
          fill="#ff758f"
        />
        {/* Colmillitos adorables */}
        <path d="M 37.5 77.5 L 39 80.5 L 40.8 77.8 Z" fill="#ffffff" />
        <path d="M 48.2 77.8 L 50 80.5 L 51.5 77.5 Z" fill="#ffffff" />
      </g>
    )
  }

  if (mood === 'sad') {
    return (
      <path
        d="M 37 82 Q 44.5 77 52 82"
        fill="none"
        stroke={OUTLINE}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    )
  }

  if (mood === 'dirty') {
    return (
      <path
        d="M 36 80 Q 40 77.5 44 80 Q 48 82.5 52 79.5"
        fill="none"
        stroke={OUTLINE}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    )
  }

  if (mood === 'sleeping') {
    return (
      <ellipse
        cx="44"
        cy="79"
        rx="3.2"
        ry="2.3"
        fill="#f2849e"
        stroke={OUTLINE}
        strokeWidth="2"
      />
    )
  }

  return (
    <path
      d="M 36 78 Q 40.5 81.5 44.5 78.8 Q 48.5 81.5 53 78"
      fill="none"
      stroke={OUTLINE}
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  )
}

/** Ilustración SVG vectorial estilo anime de Bulbasaur bebé. */
export function BulbasaurSvg({ mood }: CreatureSvgProps) {
  const uid = useId()
  const skinGradId = `${uid}-bulba-skin`
  const bulbGradId = `${uid}-bulba-bulb`
  const bodyOffsetY = mood === 'sleeping' ? 3 : 0

  return (
    <>
      <defs>
        <linearGradient id={skinGradId} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#94ebd0" />
          <stop offset="55%" stopColor="#62c7aa" />
          <stop offset="100%" stopColor="#3c9780" />
        </linearGradient>
        <linearGradient id={bulbGradId} x1="0.2" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#84e26f" />
          <stop offset="55%" stopColor="#46ad4f" />
          <stop offset="100%" stopColor="#266e36" />
        </linearGradient>
      </defs>

      {/* Sombra suave en el suelo */}
      <ellipse
        cx="64"
        cy="112"
        rx="40"
        ry="7.5"
        fill="#18362e"
        opacity="0.14"
      />

      <g transform={`translate(0, ${bodyOffsetY})`}>
        {/* Bulbo vegetal en el lomo */}
        <path
          d="M 52 54 C 50 35, 62 21, 79 16 C 81 15, 83 18, 81 21 C 94 26, 105 41, 102 59 C 98 72, 74 74, 52 54 Z"
          fill={`url(#${bulbGradId})`}
          stroke={OUTLINE}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        {/* Brillo cel-shading del bulbo */}
        <path
          d="M 60 44 C 60 32, 68 24, 77 20 C 73 30, 72 41, 74 51 Z"
          fill="#b4f58c"
          opacity="0.55"
        />
        {/* Pliegues de hojas del bulbo */}
        <path
          d="M 79 18 C 72 30, 72 47, 78 60"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M 80 19 C 89 30, 94 46, 91 61"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Pata trasera derecha (en segundo plano) */}
        <path
          d="M 85 88 L 85 104 Q 89 107 95 104 L 96 86 Z"
          fill="#3f967f"
          stroke={OUTLINE}
          strokeWidth="3"
          strokeLinejoin="round"
        />

        {/* Pata delantera derecha (en segundo plano) */}
        <path
          d="M 60 89 L 60 105 Q 65 108 71 105 L 72 88 Z"
          fill="#47a68d"
          stroke={OUTLINE}
          strokeWidth="3"
          strokeLinejoin="round"
        />

        {/* Cuerpo rechoncho */}
        <path
          d="M 38 66 C 45 50, 78 46, 96 60 C 107 69, 107 88, 95 96 C 78 103, 50 102, 38 92 Z"
          fill={`url(#${skinGradId})`}
          stroke={OUTLINE}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        {/* Manchas características del lomo */}
        <path
          d="M 72 67 C 77 64, 83 68, 81 74 C 78 78, 70 75, 72 67 Z"
          fill="#226858"
        />
        <path
          d="M 87 74 C 92 73, 96 79, 92 84 C 87 86, 84 79, 87 74 Z"
          fill="#226858"
        />

        {/* Pata delantera izquierda */}
        <path
          d="M 34 85 L 33 105 Q 39 109 47 105 L 48 86 Z"
          fill={`url(#${skinGradId})`}
          stroke={OUTLINE}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path
          d="M 35 105 L 36.5 108 L 38.5 105 Z M 41 105 L 43 108 L 44.5 105 Z"
          fill="#ffffff"
        />

        {/* Pata trasera izquierda */}
        <path
          d="M 73 86 L 73 105 Q 79 109 86 105 L 87 86 Z"
          fill={`url(#${skinGradId})`}
          stroke={OUTLINE}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path
          d="M 75 105 L 76.5 108 L 78.5 105 Z M 81 105 L 82.5 108 L 84 105 Z"
          fill="#ffffff"
        />

        {/* Oreja derecha (atrás) */}
        <path
          d="M 55 46 L 62 32 L 71 45 Z"
          fill="#4cb196"
          stroke={OUTLINE}
          strokeWidth="3"
          strokeLinejoin="round"
        />

        {/* Cabeza ancha redondeada */}
        <path
          d="M 21 66 C 21 48, 36 39, 53 41 C 69 43, 76 56, 75 72 C 74 86, 61 93, 44 93 C 29 93, 21 82, 21 66 Z"
          fill={`url(#${skinGradId})`}
          stroke={OUTLINE}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />

        {/* Oreja izquierda (adelante) */}
        <path
          d="M 27 49 L 31 33 L 41 44 Z"
          fill="#7de2c4"
          stroke={OUTLINE}
          strokeWidth="3"
          strokeLinejoin="round"
        />

        {/* Brillo suave en la frente */}
        <ellipse
          cx="44"
          cy="49"
          rx="12"
          ry="4.2"
          fill="#c4faea"
          opacity="0.65"
        />

        {/* Manchas características de la frente */}
        <path
          d="M 42 46 C 46 44, 51 47, 49 51 C 46 54, 40 50, 42 46 Z"
          fill="#226858"
        />
        <circle cx="53.5" cy="52.5" r="2.2" fill="#226858" />

        <BulbasaurEyes mood={mood} />
        <BulbasaurMouth mood={mood} />

        {/* Manchas de barro si está sucio */}
        {mood === 'dirty' && (
          <g>
            <path
              d="M 33 50 C 37 47, 43 50, 40 55 C 36 57, 31 54, 33 50 Z"
              fill="#7b5230"
              stroke="#4d3119"
              strokeWidth="1.5"
            />
            <path
              d="M 79 34 C 85 32, 91 37, 87 42 C 82 44, 76 39, 79 34 Z"
              fill="#7b5230"
              stroke="#4d3119"
              strokeWidth="1.5"
            />
            <path
              d="M 59 81 C 64 78, 70 82, 67 87 C 63 89, 57 86, 59 81 Z"
              fill="#6a4526"
              stroke="#4d3119"
              strokeWidth="1.5"
            />
            <circle
              cx="88"
              cy="65"
              r="3.4"
              fill="#7b5230"
              stroke="#4d3119"
              strokeWidth="1.3"
            />
          </g>
        )}
      </g>
    </>
  )
}
