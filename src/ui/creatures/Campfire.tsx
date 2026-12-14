import { CampfireSvg } from './anime/CampfireSvg.tsx'

export interface CampfireProps {
  lit: boolean
  className?: string
  animated?: boolean
}

/**
 * Fogata SVG vectorial estilo anime (`viewBox="0 0 128 80"`) para la pantalla del huevo.
 * Encendida durante el enfriamiento de «Dar calor» y apagada cuando está lista.
 */
export function Campfire({
  lit,
  className = 'w-28 h-16',
  animated = true,
}: CampfireProps) {
  return (
    <svg
      viewBox="0 0 128 80"
      role="img"
      aria-label={lit ? 'Fogata encendida' : 'Fogata apagada'}
      className={className}
    >
      <CampfireSvg lit={lit} animated={animated} />
    </svg>
  )
}
