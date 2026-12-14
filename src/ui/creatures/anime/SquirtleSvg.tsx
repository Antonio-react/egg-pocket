import { useId } from 'react'
import type { Mood } from '../../../game/types.ts'
import type { CreatureSvgProps } from './BulbasaurSvg.tsx'

const OUTLINE = '#142f4d'

function SquirtleEyes({ mood }: { mood: Mood }) {
  const uid = useId()
  const irisId = `${uid}-squirtle-iris`

  if (mood === 'happy') {
    return (
      <g>
        <path
          d="M 32 49 Q 37.5 40.5 43.5 48.5"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M 55 49 Q 61 40 67.5 48.5"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <ellipse
          cx="29.5"
          cy="55.5"
          rx="4.6"
          ry="2.5"
          fill="#ff8fa3"
          opacity="0.88"
        />
        <ellipse
          cx="69"
          cy="55.5"
          rx="5.2"
          ry="2.7"
          fill="#ff8fa3"
          opacity="0.88"
        />
      </g>
    )
  }

  if (mood === 'sleeping') {
    return (
      <g>
        <path
          d="M 33 48 Q 38 52 43 48"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M 55.5 48 Q 61.5 52 67 48"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <ellipse
          cx="29.5"
          cy="54"
          rx="4"
          ry="2.1"
          fill="#ff9eb0"
          opacity="0.65"
        />
        <ellipse
          cx="68.5"
          cy="54"
          rx="4.3"
          ry="2.2"
          fill="#ff9eb0"
          opacity="0.65"
        />
      </g>
    )
  }

  if (mood === 'dirty') {
    return (
      <g>
        <path
          d="M 32 44 L 42 48 L 32 52"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 67.5 44 L 57.5 48 L 67.5 52"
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
          <stop offset="0%" stopColor="#d95343" />
          <stop offset="55%" stopColor="#9c2c22" />
          <stop offset="100%" stopColor="#591510" />
        </linearGradient>
      </defs>

      {/* Ojo izquierdo */}
      <ellipse
        cx="37.5"
        cy="47.5"
        rx="4.8"
        ry="6.6"
        fill="#ffffff"
        stroke={OUTLINE}
        strokeWidth="2.4"
      />
      <ellipse cx="37.2" cy="48" rx="3.5" ry="5.1" fill={`url(#${irisId})`} />
      <ellipse cx="37.2" cy="48.5" rx="1.7" ry="2.6" fill="#2b0a08" />
      <circle cx="36" cy="45" r="1.6" fill="#ffffff" />
      <circle cx="38.6" cy="50.6" r="0.8" fill="#ffffff" opacity="0.85" />

      {/* Ojo derecho */}
      <ellipse
        cx="61"
        cy="47.5"
        rx="6"
        ry="7"
        fill="#ffffff"
        stroke={OUTLINE}
        strokeWidth="2.4"
      />
      <ellipse cx="60.5" cy="48" rx="4.4" ry="5.5" fill={`url(#${irisId})`} />
      <ellipse cx="60.5" cy="48.5" rx="2.1" ry="2.8" fill="#2b0a08" />
      <circle cx="58.7" cy="44.7" r="1.9" fill="#ffffff" />
      <circle cx="62.7" cy="50.8" r="1" fill="#ffffff" opacity="0.85" />

      {isSad ? (
        <>
          <path
            d="M 31 39 Q 36 38 41.5 35.5"
            fill="none"
            stroke={OUTLINE}
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <path
            d="M 55 35.5 Q 60.5 38 67 39"
            fill="none"
            stroke={OUTLINE}
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <path
            d="M 34.5 53.5 C 32 57.5, 32.5 61, 34.8 61.5 C 37.2 61, 37 57.5, 34.5 53.5 Z"
            fill="#6ed4ff"
            stroke="#2a79b5"
            strokeWidth="1.2"
          />
          <path
            d="M 56 53.5 Q 61 56 65.5 53.5"
            fill="none"
            stroke="#7be0ff"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <path
            d="M 33 38.5 Q 37.5 36.5 42 38.5"
            fill="none"
            stroke={OUTLINE}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M 55.5 38.5 Q 61 36.2 66 38.5"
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

function SquirtleMouth({ mood }: { mood: Mood }) {
  if (mood === 'happy') {
    return (
      <g>
        <path
          d="M 39 59 Q 49 61 59 59 Q 57 68.5 49 68.5 Q 41 68.5 39 59 Z"
          fill="#9e2a45"
          stroke={OUTLINE}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M 43.5 64.5 Q 49 62 54.5 64.5 Q 52 68 49 68 Q 46 68 43.5 64.5 Z"
          fill="#ff758f"
        />
      </g>
    )
  }

  if (mood === 'sad') {
    return (
      <path
        d="M 41 63 Q 49 58 57 63"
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
        d="M 40 61.5 Q 44.5 59 49 61.5 Q 53.5 64 57.5 61"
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
        cx="49"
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
      d="M 41 59.5 Q 49 64.5 57 59.5"
      fill="none"
      stroke={OUTLINE}
      strokeWidth="2.3"
      strokeLinecap="round"
    />
  )
}

/** Ilustración SVG vectorial estilo anime de Squirtle bebé. */
export function SquirtleSvg({ mood }: CreatureSvgProps) {
  const uid = useId()
  const skinGradId = `${uid}-squirtle-skin`
  const shellGradId = `${uid}-squirtle-shell`
  const plastronGradId = `${uid}-squirtle-plastron`
  const bodyOffsetY = mood === 'sleeping' ? 3 : 0

  return (
    <>
      <defs>
        <linearGradient id={skinGradId} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#94dcff" />
          <stop offset="55%" stopColor="#58b8eb" />
          <stop offset="100%" stopColor="#3283bf" />
        </linearGradient>
        <linearGradient id={shellGradId} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#c46a33" />
          <stop offset="60%" stopColor="#9c4b1e" />
          <stop offset="100%" stopColor="#6e3010" />
        </linearGradient>
        <linearGradient id={plastronGradId} x1="0.3" y1="0" x2="0.7" y2="1">
          <stop offset="0%" stopColor="#fff3bd" />
          <stop offset="100%" stopColor="#e2be68" />
        </linearGradient>
      </defs>

      {/* Sombra en el suelo */}
      <ellipse cx="61" cy="113" rx="36" ry="7" fill="#142f4d" opacity="0.14" />

      <g transform={`translate(0, ${bodyOffsetY})`}>
        {/* Cola azul en espiral hacia la derecha */}
        <path
          d="M 69 92 C 88 96, 108 86, 108 69 C 108 56, 94 52, 87 61 C 82 68, 86 76, 93 76 C 98 76, 100 71, 96 68 C 100 73, 96 81, 86 83 C 78 85, 72 82, 68 80 Z"
          fill={`url(#${skinGradId})`}
          stroke={OUTLINE}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path
          d="M 93 64 C 98 62, 102 67, 99 73 C 96 77, 90 76, 89 71"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="2.1"
          strokeLinecap="round"
        />

        {/* Caparazón trasero castaño */}
        <path
          d="M 55 60 C 74 59, 85 73, 81 91 C 78 99, 65 101, 52 98 Z"
          fill={`url(#${shellGradId})`}
          stroke={OUTLINE}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        {/* Líneas de placas del caparazón */}
        <path
          d="M 65 73 L 78 72 M 66 86 L 80 86"
          fill="none"
          stroke="#5c260a"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Borde crema grueso entre caparazón y plastrón */}
        <path
          d="M 55 61 C 62 67, 65 86, 56 99"
          fill="none"
          stroke="#faf6eb"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        <path
          d="M 55 61 C 62 67, 65 86, 56 99"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Pata derecha */}
        <path
          d="M 58 95 L 58 107 Q 64 111 71 107 L 70 94 Z"
          fill="#3f96cf"
          stroke={OUTLINE}
          strokeWidth="3"
          strokeLinejoin="round"
        />

        {/* Pata izquierda */}
        <path
          d="M 35 95 L 34 107 Q 40 111 48 107 L 48 94 Z"
          fill={`url(#${skinGradId})`}
          stroke={OUTLINE}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />

        {/* Brazo derecho (atrás) */}
        {mood === 'happy' ? (
          <path
            d="M 66 72 Q 79 62 78 56 Q 75 53 69 60 L 63 67 Z"
            fill="#47a4de"
            stroke={OUTLINE}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M 64 72 Q 74 75 74 81 Q 70 84 63 80 Z"
            fill="#47a4de"
            stroke={OUTLINE}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}

        {/* Plastrón frontal crema */}
        <path
          d="M 33 66 C 34 58, 56 58, 60 68 C 63 83, 60 98, 46 99 C 34 99, 30 85, 33 66 Z"
          fill={`url(#${plastronGradId})`}
          stroke={OUTLINE}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        {/* Líneas características del plastrón */}
        <path
          d="M 35 77 Q 46 80 58 76 M 36 88 Q 47 91 57 87 M 46 66 L 46 97"
          fill="none"
          stroke="#c9a14a"
          strokeWidth="1.9"
          strokeLinecap="round"
        />

        {/* Brazo izquierdo (adelante) */}
        {mood === 'happy' ? (
          <path
            d="M 34 72 Q 20 62 21 56 Q 24 53 30 60 L 36 67 Z"
            fill={`url(#${skinGradId})`}
            stroke={OUTLINE}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        ) : mood === 'sad' ? (
          <path
            d="M 34 73 Q 26 82 29 87 Q 33 88 36 81 Z"
            fill={`url(#${skinGradId})`}
            stroke={OUTLINE}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M 34 72 Q 22 76 23 82 Q 27 85 35 80 Z"
            fill={`url(#${skinGradId})`}
            stroke={OUTLINE}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}

        {/* Cabeza redonda muy expresiva */}
        <path
          d="M 26 48 C 26 30, 38 22, 52 23 C 67 24, 75 35, 74 49 C 73 62, 62 69, 49 69 C 34 69, 26 60, 26 48 Z"
          fill={`url(#${skinGradId})`}
          stroke={OUTLINE}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        {/* Brillo cel-shading en la cabeza */}
        <ellipse
          cx="48"
          cy="30"
          rx="12"
          ry="4.2"
          fill="#cdefff"
          opacity="0.7"
        />

        <SquirtleEyes mood={mood} />
        <SquirtleMouth mood={mood} />

        {/* Manchas de barro/algas si está sucio */}
        {mood === 'dirty' && (
          <g>
            <path
              d="M 38 30 C 43 27, 49 30, 46 35 C 42 37, 36 34, 38 30 Z"
              fill="#6e482b"
              stroke="#442916"
              strokeWidth="1.5"
            />
            <path
              d="M 43 79 C 48 77, 53 81, 50 86 C 45 88, 41 83, 43 79 Z"
              fill="#6e482b"
              stroke="#442916"
              strokeWidth="1.5"
            />
            <circle
              cx="71"
              cy="79"
              r="3.5"
              fill="#5e4022"
              stroke="#3d2712"
              strokeWidth="1.3"
            />
          </g>
        )}
      </g>
    </>
  )
}
