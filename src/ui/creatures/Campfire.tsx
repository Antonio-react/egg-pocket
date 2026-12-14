import { CAMPFIRE_ASSETS } from './assets.ts'

export interface CampfireProps {
  lit: boolean
  className?: string
  animated?: boolean
}

/**
 * Fogata estilo anime mediante sprite WebP transparente para la pantalla del huevo.
 * Encendida durante el enfriamiento de «Dar calor» y apagada cuando está lista.
 */
export function Campfire({
  lit,
  className = 'w-28 h-24',
  animated = true,
}: CampfireProps) {
  const src = lit ? CAMPFIRE_ASSETS.lit : CAMPFIRE_ASSETS.unlit
  const fireAnimation = lit && animated ? 'animate-fire-flicker' : ''

  return (
    <div
      className={`relative inline-flex select-none items-center justify-center ${className}`.trim()}
    >
      <img
        src={src}
        alt={lit ? 'Fogata encendida' : 'Fogata apagada'}
        draggable={false}
        decoding="async"
        className={`h-full w-full object-contain ${fireAnimation}`.trim()}
      />
      {lit && animated && (
        <svg
          viewBox="0 0 128 80"
          aria-hidden="true"
          className="animate-ember-rise pointer-events-none absolute inset-0 h-full w-full"
        >
          <circle cx="48" cy="14" r="2.2" fill="#ffd95a" />
          <circle cx="80" cy="18" r="2" fill="#ff9436" />
          <circle cx="64" cy="6" r="1.8" fill="#fff099" />
        </svg>
      )}
    </div>
  )
}
