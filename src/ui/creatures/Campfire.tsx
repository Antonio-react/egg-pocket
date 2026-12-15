import { CAMPFIRE_ASSETS } from './assets.ts'

export interface CampfireProps {
  lit: boolean
  className?: string
  animated?: boolean
}

/**
 * Fogata estilo anime mediante sprites WebP transparentes para la pantalla del huevo.
 * Cuando está encendida, anima únicamente las dos capas desfasadas de llama y el resplandor
 * desde la base mientras piedras y troncos permanecen completamente fijos.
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
      <div className="relative aspect-square h-full max-w-full">
        {/* Resplandor cálido detrás del fuego */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-[12%] top-[10%] bottom-[22%] rounded-full blur-md ${
            animated ? 'animate-fire-glow' : 'opacity-80'
          }`.trim()}
          style={{
            background:
              'radial-gradient(circle, rgba(251, 146, 60, 0.55) 0%, rgba(245, 158, 11, 0.22) 48%, transparent 72%)',
          }}
        />
        {/* Capa 1: llama exterior anclada en la base (ciclo 0,9 s) */}
        <img
          src={CAMPFIRE_ASSETS.flame}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          className={`pointer-events-none absolute inset-x-0 top-0 h-[71.35%] w-full object-contain ${
            animated ? 'animate-fire-flicker' : ''
          }`.trim()}
        />
        {/* Capa 2: llama interior desfasada (ciclo 1,3 s para evitar repetición) */}
        <img
          src={CAMPFIRE_ASSETS.flame}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          className={`pointer-events-none absolute inset-x-0 top-0 h-[71.35%] w-full object-contain opacity-80 brightness-110 ${
            animated ? 'animate-fire-core' : 'scale-85'
          }`.trim()}
        />
        {/* Base fija delante: piedras y troncos iluminados */}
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
    </div>
  )
}
