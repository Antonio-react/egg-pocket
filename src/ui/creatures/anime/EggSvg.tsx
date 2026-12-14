import { useId } from 'react'
import type { SpeciesId } from '../../../game/types.ts'

export interface EggSvgProps {
  species: SpeciesId
}

const OUTLINE: Readonly<Record<SpeciesId, string>> = {
  bulbasaur: '#18362e',
  charmander: '#441a0d',
  squirtle: '#142f4d',
}

/** Ilustración SVG vectorial estilo anime de un huevo diferenciado por especie. */
export function EggSvg({ species }: EggSvgProps) {
  const uid = useId()
  const shellGradId = `${uid}-egg-shell`
  const clipId = `${uid}-egg-clip`
  const outline = OUTLINE[species]

  return (
    <>
      <defs>
        <clipPath id={clipId}>
          <path d="M 64 22 C 83 22, 98 52, 98 76 C 98 97, 83 108, 64 108 C 45 108, 30 97, 30 76 C 30 52, 45 22, 64 22 Z" />
        </clipPath>

        {species === 'bulbasaur' && (
          <linearGradient id={shellGradId} x1="0.2" y1="0" x2="0.85" y2="1">
            <stop offset="0%" stopColor="#b0f2d8" />
            <stop offset="55%" stopColor="#72cfa9" />
            <stop offset="100%" stopColor="#439b7b" />
          </linearGradient>
        )}

        {species === 'charmander' && (
          <linearGradient id={shellGradId} x1="0.2" y1="0" x2="0.85" y2="1">
            <stop offset="0%" stopColor="#ffba66" />
            <stop offset="55%" stopColor="#f57c24" />
            <stop offset="100%" stopColor="#c44414" />
          </linearGradient>
        )}

        {species === 'squirtle' && (
          <linearGradient id={shellGradId} x1="0.2" y1="0" x2="0.85" y2="1">
            <stop offset="0%" stopColor="#a6e2ff" />
            <stop offset="55%" stopColor="#5cb9eb" />
            <stop offset="100%" stopColor="#2e7cb8" />
          </linearGradient>
        )}
      </defs>

      {/* Sombra en la base */}
      <ellipse cx="64" cy="111" rx="28" ry="6" fill={outline} opacity="0.16" />

      {/* Brote vegetal en la corona del huevo de Bulbasaur */}
      {species === 'bulbasaur' && (
        <g>
          <path
            d="M 64 25 C 58 14, 49 12, 47 17 C 46 21, 54 25, 64 25 Z"
            fill="#6ed45f"
            stroke={outline}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M 64 25 C 70 12, 81 11, 82 17 C 83 22, 74 25, 64 25 Z"
            fill="#49b04a"
            stroke={outline}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
        </g>
      )}

      {/* Cuerpo base del huevo con motivo interior recortado */}
      <g clipPath={`url(#${clipId})`}>
        <rect
          x="24"
          y="18"
          width="80"
          height="96"
          fill={`url(#${shellGradId})`}
        />

        {species === 'bulbasaur' && (
          <>
            {/* Manchas orgánicas características */}
            <path
              d="M 41 44 C 48 39, 57 44, 54 53 C 50 60, 38 56, 41 44 Z"
              fill="#246d5b"
            />
            <path
              d="M 74 52 C 82 49, 91 56, 87 66 C 81 71, 70 64, 74 52 Z"
              fill="#246d5b"
            />
            <path
              d="M 45 77 C 53 73, 62 81, 58 91 C 51 96, 40 89, 45 77 Z"
              fill="#1d594a"
            />
            <circle cx="77" cy="88" r="6.5" fill="#1d594a" />
          </>
        )}

        {species === 'charmander' && (
          <>
            {/* Banda inferior crema con silueta de llamas */}
            <path
              d="M 28 73 L 39 58 L 49 71 L 63 51 L 76 70 L 89 56 L 102 74 L 102 112 L 28 112 Z"
              fill="#e8381c"
            />
            <path
              d="M 28 80 L 41 66 L 52 79 L 64 61 L 76 79 L 88 67 L 102 82 L 102 112 L 28 112 Z"
              fill="#ffcf42"
            />
            <path
              d="M 28 88 Q 46 76 64 85 Q 82 94 102 82 L 102 112 L 28 112 Z"
              fill="#fff1b0"
            />
          </>
        )}

        {species === 'squirtle' && (
          <>
            {/* Placas de caparazón marrón bordeadas en crema */}
            <polygon
              points="64,39 76,47 73,61 55,61 52,47"
              fill="#a85626"
              stroke="#faf6eb"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <polygon
              points="40,58 51,65 48,78 33,77 31,64"
              fill="#96491d"
              stroke="#faf6eb"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <polygon
              points="88,58 97,64 95,77 80,78 77,65"
              fill="#96491d"
              stroke="#faf6eb"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            {/* Olas estilizadas en la base */}
            <path
              d="M 28 85 Q 41 77 54 85 Q 67 93 80 85 Q 92 78 102 85 L 102 112 L 28 112 Z"
              fill="#d9f4ff"
              opacity="0.88"
            />
            <path
              d="M 28 92 Q 44 85 60 92 Q 76 99 102 90 L 102 112 L 28 112 Z"
              fill="#3d93cc"
              opacity="0.7"
            />
          </>
        )}

        {/* Cel-shading curvo y brillo especular anime */}
        <path
          d="M 64 22 C 83 22, 98 52, 98 76 C 98 97, 83 108, 64 108 C 76 101, 86 86, 86 67 C 86 48, 76 30, 64 22 Z"
          fill={outline}
          opacity="0.16"
        />
        <ellipse
          cx="48"
          cy="44"
          rx="6.5"
          ry="12"
          transform="rotate(-22 48 44)"
          fill="#ffffff"
          opacity="0.55"
        />
        <circle cx="44" cy="59" r="2.6" fill="#ffffff" opacity="0.5" />
      </g>

      {/* Contorno exterior nítido del huevo */}
      <path
        d="M 64 22 C 83 22, 98 52, 98 76 C 98 97, 83 108, 64 108 C 45 108, 30 97, 30 76 C 30 52, 45 22, 64 22 Z"
        fill="none"
        stroke={outline}
        strokeWidth="3.4"
      />
    </>
  )
}
