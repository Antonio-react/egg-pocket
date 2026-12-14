import { PixelSvgPaths } from './PixelSvgPaths.tsx'
import { CAMPFIRE_SPRITES } from './sprites/index.ts'

export interface CampfireProps {
  lit: boolean
  className?: string
  animated?: boolean
}

/**
 * Fogata pixel art en SVG (cuadrícula 32×20) para la pantalla del huevo.
 * Encendida durante el enfriamiento de «Dar calor» y apagada cuando está lista.
 */
export function Campfire({
  lit,
  className = 'w-28 h-16',
  animated = true,
}: CampfireProps) {
  return (
    <svg
      viewBox="0 0 32 20"
      shapeRendering="crispEdges"
      role="img"
      aria-label={lit ? 'Fogata encendida' : 'Fogata apagada'}
      className={className}
    >
      {lit ? (
        <>
          <PixelSvgPaths sprite={CAMPFIRE_SPRITES.litBase} />
          <g className={animated ? 'animate-fire-flicker' : undefined}>
            <PixelSvgPaths sprite={CAMPFIRE_SPRITES.flameOuter} />
          </g>
          <g className={animated ? 'animate-fire-core' : undefined}>
            <PixelSvgPaths sprite={CAMPFIRE_SPRITES.flameInner} />
          </g>
          <g className={animated ? 'animate-ember-rise' : undefined}>
            <PixelSvgPaths sprite={CAMPFIRE_SPRITES.embers} />
          </g>
        </>
      ) : (
        <PixelSvgPaths sprite={CAMPFIRE_SPRITES.unlit} />
      )}
    </svg>
  )
}
