import { useId } from 'react'

export interface CampfireSvgProps {
  lit: boolean
  animated: boolean
}

const OUTLINE = '#351b12'

/** Ilustración SVG vectorial estilo anime de la fogata (encendida o apagada). */
export function CampfireSvg({ lit, animated }: CampfireSvgProps) {
  const uid = useId()
  const glowId = `${uid}-fire-glow`
  const flameOuterId = `${uid}-fire-outer`
  const flameInnerId = `${uid}-fire-inner`

  return (
    <>
      <defs>
        <radialGradient id={glowId} cx="50%" cy="55%" r="50%">
          <stop offset="0%" stopColor="#ffbd3b" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#ff7824" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={flameOuterId} x1="0.5" y1="1" x2="0.5" y2="0">
          <stop offset="0%" stopColor="#e63917" />
          <stop offset="60%" stopColor="#ff7c24" />
          <stop offset="100%" stopColor="#ffd247" />
        </linearGradient>
        <linearGradient id={flameInnerId} x1="0.5" y1="1" x2="0.5" y2="0">
          <stop offset="0%" stopColor="#ffbe33" />
          <stop offset="100%" stopColor="#fff8b8" />
        </linearGradient>
      </defs>

      {/* Resplandor detrás del fuego cuando está encendido */}
      {lit && (
        <ellipse cx="64" cy="40" rx="44" ry="30" fill={`url(#${glowId})`} />
      )}

      {/* Troncos cruzados */}
      <g>
        <path
          d="M 28 48 L 96 63 Q 100 60 98 55 L 33 41 Q 27 43 28 48 Z"
          fill={lit ? '#7d4420' : '#4f4642'}
          stroke={OUTLINE}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          d="M 98 48 L 30 63 Q 26 60 28 55 L 93 41 Q 99 43 98 48 Z"
          fill={lit ? '#995529' : '#635954'}
          stroke={OUTLINE}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        {/* Vetas y cortes de los troncos */}
        <ellipse
          cx="30"
          cy="59"
          rx="3.5"
          ry="4.5"
          fill={lit ? '#cfa16d' : '#7d736e'}
          stroke={OUTLINE}
          strokeWidth="2"
        />
        <ellipse
          cx="97"
          cy="59"
          rx="3.5"
          ry="4.5"
          fill={lit ? '#cfa16d' : '#7d736e'}
          stroke={OUTLINE}
          strokeWidth="2"
        />
      </g>

      {/* Anillo de piedras redondeadas */}
      <g>
        <ellipse
          cx="28"
          cy="66"
          rx="11"
          ry="6"
          fill="#7a8494"
          stroke={OUTLINE}
          strokeWidth="2.6"
        />
        <ellipse
          cx="46"
          cy="69"
          rx="11.5"
          ry="6"
          fill="#96a0b0"
          stroke={OUTLINE}
          strokeWidth="2.6"
        />
        <ellipse
          cx="65"
          cy="70"
          rx="12"
          ry="6.2"
          fill="#858fa0"
          stroke={OUTLINE}
          strokeWidth="2.6"
        />
        <ellipse
          cx="84"
          cy="69"
          rx="11.5"
          ry="6"
          fill="#96a0b0"
          stroke={OUTLINE}
          strokeWidth="2.6"
        />
        <ellipse
          cx="100"
          cy="66"
          rx="10.5"
          ry="5.8"
          fill="#7a8494"
          stroke={OUTLINE}
          strokeWidth="2.6"
        />
      </g>

      {lit ? (
        <>
          {/* Llamas exteriores estilo anime */}
          <g className={animated ? 'animate-fire-flicker' : undefined}>
            <path
              d="M 41 54 C 34 42, 41 28, 49 21 C 51 28, 54 30, 56 26 C 58 17, 62 11, 66 8 C 70 16, 76 21, 76 30 C 79 25, 84 26, 86 33 C 91 44, 86 55, 76 58 C 66 61, 50 61, 41 54 Z"
              fill={`url(#${flameOuterId})`}
              stroke={OUTLINE}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
          </g>

          {/* Núcleo cálido de la llama */}
          <g className={animated ? 'animate-fire-core' : undefined}>
            <path
              d="M 50 54 C 47 45, 53 34, 60 28 C 62 32, 64 25, 66 22 C 70 29, 77 36, 76 47 C 75 55, 60 59, 50 54 Z"
              fill={`url(#${flameInnerId})`}
            />
          </g>

          {/* Chispas ascendentes */}
          <g className={animated ? 'animate-ember-rise' : undefined}>
            <circle cx="46" cy="14" r="2.2" fill="#ffd95a" />
            <circle cx="82" cy="16" r="2" fill="#ff9436" />
            <circle cx="64" cy="4" r="1.7" fill="#fff099" />
          </g>
        </>
      ) : (
        <>
          {/* Brasitas tenues apagadas y humo suave */}
          <ellipse cx="64" cy="54" rx="10" ry="3.5" fill="#3a3330" />
          <circle cx="60" cy="54" r="2.2" fill="#8f2c1b" />
          <circle cx="68" cy="53.5" r="1.8" fill="#a83b22" />
          <g
            className={animated ? 'animate-smoke-rise' : undefined}
            opacity="0.55"
          >
            <path
              d="M 59 46 C 54 39, 63 33, 58 25"
              fill="none"
              stroke="#9ca3af"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M 70 44 C 74 37, 67 31, 71 23"
              fill="none"
              stroke="#cbd5e1"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
        </>
      )}
    </>
  )
}
