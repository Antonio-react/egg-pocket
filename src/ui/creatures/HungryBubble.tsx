import type { SpeciesId } from '../../game/types.ts'
import { PixelIcon } from '../components/PixelIcon.tsx'
import { HUNGRY_BUBBLE_POSITION } from './metadata.ts'

export interface HungryBubbleProps {
  species: SpeciesId
  curled: boolean
  animated: boolean
}

/**
 * Bocadillo pequeño con la manzana de los botones (saciedad < 25). Se ancla por su esquina
 * inferior derecha, junto a la cabeza, para que no la tape con ningún tamaño de criatura.
 */
export function HungryBubble({ species, curled, animated }: HungryBubbleProps) {
  const { right, bottom } =
    HUNGRY_BUBBLE_POSITION[species][curled ? 'curled' : 'awake']

  return (
    <div
      aria-hidden="true"
      data-accent="hungry"
      className={`pointer-events-none absolute rounded-[5px] border-[3px] border-[#23263b] bg-[#fbf7e9] p-[5px] ${
        animated ? 'animate-anime-float' : ''
      }`.trim()}
      style={{ right: `${right}%`, bottom: `${bottom}%` }}
    >
      <PixelIcon name="apple" className="block h-7 w-7" />
      <svg
        viewBox="0 0 7 4"
        shapeRendering="crispEdges"
        className="absolute top-full left-4 h-3 w-[21px]"
      >
        <path d="M0 0h7v1H6v1H5v1H4v1H3V3H2V2H1V1H0z" fill="#23263b" />
        <path d="M1 0h5v1H5v1H4v1H3V2H2V1H1z" fill="#fbf7e9" />
      </svg>
    </div>
  )
}
