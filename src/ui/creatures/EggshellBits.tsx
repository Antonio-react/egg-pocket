import { useId } from 'react'
import type { SpeciesId } from '../../game/types.ts'

const OUTLINE = '#2f3a45'
const SHELL_INSIDE = '#fff4d6'
const SHELL_INSIDE_SHADE = '#efe3c2'

/** Colores de la parte de abajo de cada huevo: el fondo y su dibujo. */
const SHELL_COLORS: Readonly<
  Record<
    SpeciesId,
    { readonly base: string; readonly dark: string; readonly mid?: string }
  >
> = {
  bulbasaur: { base: '#8fd4b4', dark: '#3f8f78' },
  charmander: { base: '#fbe3a6', dark: '#e5463a', mid: '#f58a2c' },
  squirtle: { base: '#8fcbe6', dark: '#b5653a' },
}

/** Formas de trozo roto, centradas en 0,0 (unos 10-12 de ancho). */
const SHAPES = [
  'M -5 -1 L -1 -3.5 L 4 -2.5 L 5.5 1 L 1 3 L -4 2.5 Z',
  'M -4 2 L -1 -3 L 4.5 -0.5 L 2 2.8 Z',
  'M -6 0 L -2 -2.5 L 3 -2 L 6.5 0.5 L 2 2.5 L -3 2 Z',
  'M -3.5 -2 L 2 -3 L 4 1 L 0 3 L -4 1 Z',
] as const

interface ShardSpec {
  x: number
  y: number
  rotate: number
  scale: number
  shape: number
  /** Caído boca arriba: se ve el crema de dentro. */
  inside?: boolean
  /** Lleva un poco del dibujo de su huevo. */
  pattern?: boolean
}

/** Nueve trozos a los lados de los pies, en la caja de 128 × 128 del dibujo. */
const SHARDS: readonly ShardSpec[] = [
  { x: 6, y: 120, rotate: 8, scale: 0.9, shape: 3, pattern: true },
  { x: 15, y: 115, rotate: -15, scale: 1.35, shape: 0, pattern: true },
  { x: 26, y: 122, rotate: 25, scale: 0.85, shape: 1, inside: true },
  { x: 34, y: 117, rotate: -40, scale: 0.55, shape: 3 },
  { x: 46, y: 125, rotate: 12, scale: 0.5, shape: 1, inside: true },
  { x: 88, y: 125, rotate: -10, scale: 0.55, shape: 3 },
  { x: 100, y: 121, rotate: 30, scale: 1, shape: 2, inside: true },
  { x: 113, y: 117, rotate: -8, scale: 1.3, shape: 2, pattern: true },
  { x: 122, y: 122, rotate: 22, scale: 0.7, shape: 0 },
]

/** Un poco del dibujo del huevo: mancha, llamas u onda con hexágono. */
function PatternBit({ species }: { species: SpeciesId }) {
  const colors = SHELL_COLORS[species]
  if (species === 'bulbasaur') {
    return <ellipse cx="2" cy="0.5" rx="2.6" ry="2" fill={colors.dark} />
  }
  if (species === 'charmander') {
    return (
      <>
        <path
          d="M -7 -4 Q -4 0 -2 -3 Q 0 1 2 -3 Q 4 0 7 -4 L 7 -6 L -7 -6 Z"
          fill={colors.dark}
        />
        <path
          d="M -7 -2.5 Q -4 1.2 -2 -1.6 Q 0 2.2 2 -1.6 Q 4 1.2 7 -2.5 L 7 -4 Q 4 0 2 -3 Q 0 1 -2 -3 Q -4 0 -7 -4 Z"
          fill={colors.mid}
        />
      </>
    )
  }
  return (
    <>
      <path
        d="M -7 1.5 Q -3 -1 1 1.5 Q 4 3.5 7 1.5"
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.1"
      />
      <path
        d="M 1.5 -4 L 5 -4 L 6.5 -1.5 L 5 1 L 1.5 1 L 0 -1.5 Z"
        fill={colors.dark}
      />
    </>
  )
}

function Shard({
  species,
  spec,
  clipId,
}: {
  species: SpeciesId
  spec: ShardSpec
  clipId: string
}) {
  const d = SHAPES[spec.shape]
  const transform = `translate(${spec.x} ${spec.y}) rotate(${spec.rotate}) scale(${spec.scale})`

  if (spec.inside) {
    return (
      <g transform={transform}>
        <path
          d={d}
          fill={SHELL_INSIDE}
          stroke={OUTLINE}
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        <path d={d} transform="scale(.55)" fill={SHELL_INSIDE_SHADE} />
      </g>
    )
  }

  return (
    <g transform={transform}>
      {/* El grosor de la cáscara, crema, asoma por un lado. */}
      <path
        d={d}
        transform="translate(0.6 -0.9)"
        fill={SHELL_INSIDE}
        stroke={OUTLINE}
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <defs>
        <clipPath id={clipId}>
          <path d={d} />
        </clipPath>
      </defs>
      <path d={d} fill={SHELL_COLORS[species].base} />
      {spec.pattern && (
        <g clipPath={`url(#${clipId})`}>
          <PatternBit species={species} />
        </g>
      )}
      <path
        d={d}
        fill="none"
        stroke={OUTLINE}
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
    </g>
  )
}

export interface EggshellBitsProps {
  species: SpeciesId
}

/**
 * Trozos de la cáscara de su huevo en el suelo, a los lados de la criatura recién
 * nacida, con los colores de la parte de abajo del huevo. Provisional: a falta de
 * que se revise el dibujo.
 */
export function EggshellBits({ species }: EggshellBitsProps) {
  const id = useId()

  return (
    <svg
      viewBox="0 0 128 128"
      aria-hidden="true"
      data-accent="eggshell"
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
    >
      {SHARDS.map((spec, index) => (
        <Shard
          key={index}
          species={species}
          spec={spec}
          clipId={`${id}-${index}`}
        />
      ))}
    </svg>
  )
}
