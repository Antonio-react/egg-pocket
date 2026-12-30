import type { SpeciesId, Stage } from '../../game/types.ts'
import { PixelIcon } from '../components/PixelIcon.tsx'
import { getHungryBubblePosition } from './metadata.ts'

export interface HungryBubbleProps {
  species: SpeciesId
  stage?: Stage
  curled: boolean
  animated: boolean
}

/**
 * Bocadillo pequeño con la manzana de los botones (saciedad < 25). Se ancla por su esquina
 * inferior derecha, junto a la cabeza, para que no la tape con ningún tamaño de criatura.
 *
 * El marco y el rabito son un solo SVG: como la posición va en %, cae en decimales de
 * píxel, y si fueran dos piezas cada una se redondearía por su lado y quedaría una raya
 * entre el cuadrado y el rabito.
 */
export function HungryBubble({
  species,
  stage = 1,
  curled,
  animated,
}: HungryBubbleProps) {
  const { right, bottom } = getHungryBubblePosition(species, stage)[
    curled ? 'curled' : 'awake'
  ]

  return (
    <div
      aria-hidden="true"
      data-accent="hungry"
      className={`pointer-events-none absolute h-11 w-11 ${
        animated ? 'animate-anime-float' : ''
      }`.trim()}
      style={{ right: `${right}%`, bottom: `${bottom}%` }}
    >
      <svg
        viewBox="0 0 44 56"
        shapeRendering="crispEdges"
        className="absolute top-0 left-0 h-14 w-11"
      >
        <rect width="44" height="44" rx="5" fill="#66666d" />
        <rect x="3" y="3" width="38" height="38" rx="2" fill="#fbf7e9" />
        <g transform="translate(19 41) scale(3)">
          <path d="M0 0h7v1H6v1H5v1H4v1H3V3H2V2H1V1H0z" fill="#66666d" />
          <path d="M1 0h5v1H5v1H4v1H3V2H2V1H1z" fill="#fbf7e9" />
        </g>
      </svg>
      <PixelIcon name="apple" className="absolute top-2 left-2 block h-7 w-7" />
    </div>
  )
}
