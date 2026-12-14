import type { CompiledSprite } from './pixelArt.ts'

export interface PixelSvgPathsProps {
  sprite: CompiledSprite
}

/** Renderiza las rutas SVG compiladas de un sprite pixel art. */
export function PixelSvgPaths({ sprite }: PixelSvgPathsProps) {
  return (
    <>
      {sprite.paths.map((path) => (
        <path key={path.color} d={path.d} fill={path.color} />
      ))}
    </>
  )
}
