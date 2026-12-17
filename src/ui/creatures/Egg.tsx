import { getSpecies } from '../../game/data/species.ts'
import type { SpeciesId } from '../../game/types.ts'
import { CAMPFIRE_ASSETS, getEggAsset } from './assets.ts'

export interface EggProps {
  species: SpeciesId
  warming?: boolean
  readyToHatch?: boolean
  showCampfire?: boolean
  nightLighting?: boolean
  className?: string
  animated?: boolean
}

function ReadyTwinkle({ animated }: { animated: boolean }) {
  return (
    <svg
      viewBox="0 0 128 128"
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${
        animated ? 'animate-anime-twinkle' : ''
      }`.trim()}
    >
      <path
        d="M 103 22 Q 104.5 27 110 28.5 Q 104.5 30 103 35 Q 101.5 30 96 28.5 Q 101.5 27 103 22 Z"
        fill="#ffd95a"
        stroke="#e59a16"
        strokeWidth="1.2"
      />
      <path
        d="M 22 34 Q 23 38 27 39 Q 23 40 22 44 Q 21 40 17 39 Q 21 38 22 34 Z"
        fill="#ffd95a"
        stroke="#e59a16"
        strokeWidth="1"
      />
    </svg>
  )
}

/**
 * Huevo estilo anime diferenciado por especie mediante sprite WebP transparente.
 * Con `showCampfire`, coloca la fogata por capas: la llama sale de los troncos
 * con una parte detrás del huevo y otra delante lamiendo su base, e ilumina el huevo desde abajo.
 */
export function Egg({
  species,
  warming = false,
  readyToHatch = false,
  showCampfire = true,
  nightLighting = showCampfire,
  className = '',
  animated = true,
}: EggProps) {
  const speciesName = getSpecies(species).name
  const src = getEggAsset(species)

  const eggAnimation = !animated
    ? ''
    : readyToHatch
      ? 'animate-egg-hatch'
      : warming
        ? 'animate-egg-warm'
        : 'animate-egg-idle'

  const statusLabel = readyToHatch
    ? `Huevo de ${speciesName} listo para eclosionar`
    : warming
      ? `Huevo de ${speciesName} calentándose`
      : `Huevo de ${speciesName}`

  const eggLightingClass = warming
    ? 'bg-[linear-gradient(180deg,rgba(15,20,52,0.48)_0%,rgba(15,20,52,0.16)_52%,rgba(255,168,76,0.40)_100%)]'
    : 'bg-[linear-gradient(180deg,rgba(15,20,52,0.52)_0%,rgba(15,20,52,0.24)_65%,rgba(15,20,52,0.08)_100%)]'

  if (!showCampfire) {
    return (
      <div
        className={`relative inline-flex select-none items-center justify-center ${
          className || 'h-32 w-32'
        }`.trim()}
      >
        <img
          src={src}
          alt={statusLabel}
          draggable={false}
          decoding="async"
          className={`h-full w-full object-contain ${eggAnimation}`.trim()}
        />
        {nightLighting && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 ${eggLightingClass} ${eggAnimation}`.trim()}
            style={{
              maskImage: `url(${src})`,
              WebkitMaskImage: `url(${src})`,
              maskSize: 'contain',
              WebkitMaskSize: 'contain',
              maskRepeat: 'no-repeat',
              WebkitMaskRepeat: 'no-repeat',
              maskPosition: 'center',
              WebkitMaskPosition: 'center',
            }}
          />
        )}
        {readyToHatch && <ReadyTwinkle animated={animated} />}
      </div>
    )
  }

  return (
    <div
      className={`relative inline-flex h-44 w-[134px] select-none items-end justify-center ${className}`.trim()}
    >
      {warming && (
        <>
          {/* Resplandor cálido detrás de la fogata y el huevo */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -bottom-10 left-1/2 z-0 h-[190px] w-[260px] -translate-x-1/2 ${
              animated ? 'animate-fire-glow' : 'opacity-80'
            }`.trim()}
            style={{
              background:
                'radial-gradient(closest-side, rgba(251, 146, 60, 0.45), rgba(245, 158, 11, 0.18) 50%, transparent)',
            }}
          />
          {/* Llama trasera saliendo de los troncos detrás del huevo */}
          <img
            src={CAMPFIRE_ASSETS.flame}
            alt=""
            aria-hidden="true"
            data-layer="back-flame"
            draggable={false}
            decoding="async"
            className={`pointer-events-none absolute bottom-[39px] left-1/2 z-10 h-24 w-[134px] -translate-x-1/2 object-contain ${
              animated ? 'animate-fire-flicker' : ''
            }`.trim()}
          />
        </>
      )}

      {/* Huevo en la capa intermedia, más oscuro arriba y cálido abajo cuando hay fuego */}
      <div className="relative z-20 mb-16 h-28 w-28">
        <img
          src={src}
          alt={statusLabel}
          draggable={false}
          decoding="async"
          className={`h-full w-full object-contain ${eggAnimation}`.trim()}
        />
        {nightLighting && (
          <div
            aria-hidden="true"
            data-testid="egg-night-lighting"
            className={`pointer-events-none absolute inset-0 ${eggLightingClass} ${eggAnimation}`.trim()}
            style={{
              maskImage: `url(${src})`,
              WebkitMaskImage: `url(${src})`,
              maskSize: 'contain',
              WebkitMaskSize: 'contain',
              maskRepeat: 'no-repeat',
              WebkitMaskRepeat: 'no-repeat',
              maskPosition: 'center',
              WebkitMaskPosition: 'center',
            }}
          />
        )}
        {readyToHatch && <ReadyTwinkle animated={animated} />}
      </div>

      {warming ? (
        <>
          {/* Llama delantera que lame y tapa suavemente la parte inferior del huevo */}
          <img
            src={CAMPFIRE_ASSETS.flame}
            alt=""
            aria-hidden="true"
            data-layer="front-flame"
            draggable={false}
            decoding="async"
            className={`pointer-events-none absolute bottom-7 left-1/2 z-30 h-[84px] w-[118px] -translate-x-1/2 object-contain ${
              animated ? 'animate-fire-flicker [animation-delay:-0.4s]' : ''
            }`.trim()}
          />
          {/* Base fija de piedras y troncos delante abajo */}
          <img
            src={CAMPFIRE_ASSETS.litBase}
            alt="Fogata encendida"
            draggable={false}
            decoding="async"
            className="pointer-events-none absolute bottom-0 left-1/2 z-40 size-[134px] -translate-x-1/2 object-contain"
          />
          {animated && (
            <svg
              viewBox="0 0 128 80"
              aria-hidden="true"
              className="animate-ember-rise pointer-events-none absolute bottom-[45px] left-1/2 z-50 h-20 w-24 -translate-x-1/2"
            >
              <circle cx="48" cy="14" r="2.2" fill="#ffd95a" />
              <circle cx="80" cy="18" r="2" fill="#ff9436" />
              <circle cx="64" cy="6" r="1.8" fill="#fff099" />
            </svg>
          )}
        </>
      ) : (
        <img
          src={CAMPFIRE_ASSETS.unlit}
          alt="Fogata apagada"
          draggable={false}
          decoding="async"
          className="pointer-events-none absolute bottom-0 left-1/2 z-10 size-[134px] -translate-x-1/2 object-contain"
        />
      )}
    </div>
  )
}
