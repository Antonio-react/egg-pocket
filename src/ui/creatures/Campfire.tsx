import { CAMPFIRE_ASSETS } from './assets.ts'

export interface CampfireProps {
  lit: boolean
  className?: string
  animated?: boolean
}

/**
 * Fogata estilo anime mediante sprites WebP transparentes para la pantalla del huevo.
 * Cuando está encendida, anima únicamente la llama y las chispas mientras piedras y troncos permanecen quietos.
 */
export function Campfire({
  lit,
  className = 'w-28 h-24',
  animated = true,
}: CampfireProps) {
  if (!lit) {
    return (
      <div
        className={`relative inline-flex select-none items-center justify-center ${className}`.trim()}
      >
        <img
          src={CAMPFIRE_ASSETS.unlit}
          alt="Fogata apagada"
          draggable={false}
          decoding="async"
          className="h-full w-full object-contain"
        />
      </div>
    )
  }

  return (
    <div
      className={`relative inline-flex select-none items-center justify-center ${className}`.trim()}
    >
      {/* Capa trasera: solo la llama animada */}
      <img
        src={CAMPFIRE_ASSETS.flame}
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        className={`pointer-events-none absolute inset-0 h-full w-full object-contain ${
          animated ? 'animate-fire-flicker' : ''
        }`.trim()}
      />
      {/* Capa delantera fija: piedras y troncos iluminados */}
      <img
        src={CAMPFIRE_ASSETS.litBase}
        alt="Fogata encendida"
        draggable={false}
        decoding="async"
        className="relative h-full w-full object-contain"
      />
      {animated && (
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
