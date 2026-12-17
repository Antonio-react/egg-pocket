import type { CSSProperties } from 'react'
import type { CreaturePose } from '../../game/types.ts'
import { CHARMANDER_FLAME } from './metadata.ts'

export interface CharmanderSpriteProps {
  src: string
  alt: string
  pose: CreaturePose
  isNight: boolean
  animated: boolean
}

const LAYER_CLASS =
  'pointer-events-none absolute inset-0 h-full w-full object-contain'

/**
 * Dibujo de Charmander separado en dos recortes del mismo sprite: la llama de la cola, que
 * sube y baja desde la punta, y el resto del cuerpo, que no se deforma. De noche, la llama
 * no se oscurece y aclara la piel que tiene cerca.
 */
export function CharmanderSprite({
  src,
  alt,
  pose,
  isNight,
  animated,
}: CharmanderSpriteProps) {
  const { outline, tip, light, tilt } = CHARMANDER_FLAME[pose]
  const flameClip = `polygon(${outline.join(', ')})`
  // Todo el dibujo menos la llama: rectángulo completo con el contorno de la llama como hueco.
  const bodyClip = `polygon(evenodd, 0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%, ${outline.join(', ')}, ${outline[0]}, 0% 0%)`
  const skinMask = `radial-gradient(circle at ${light.x}% ${light.y}%, rgba(0, 0, 0, 0.85) 8%, rgba(0, 0, 0, 0.4) 24%, transparent 44%)`
  const flameStyle: CSSProperties & Record<'--flame-tilt', string> = {
    clipPath: flameClip,
    transformOrigin: `${tip.x}% ${tip.y}%`,
    '--flame-tilt': `${tilt}deg`,
  }

  return (
    <>
      <img
        src={src}
        alt=""
        aria-hidden="true"
        data-layer="tail-flame"
        draggable={false}
        decoding="async"
        className={`${LAYER_CLASS} saturate-110 ${isNight ? 'brightness-[1.22]' : ''} ${
          animated ? 'animate-tail-flame' : ''
        }`.trim()}
        style={flameStyle}
      />
      <img
        src={src}
        alt={alt}
        draggable={false}
        decoding="async"
        className={`relative h-full w-full object-contain ${
          isNight ? 'brightness-[0.82] saturate-[0.92]' : ''
        }`.trim()}
        style={{ clipPath: bodyClip }}
      />
      {isNight && (
        <img
          src={src}
          alt=""
          aria-hidden="true"
          data-testid="charmander-skin-light"
          draggable={false}
          decoding="async"
          className={`${LAYER_CLASS} brightness-[1.12] saturate-[1.45] sepia-[0.18] ${
            animated ? 'animate-flame-light' : ''
          }`.trim()}
          style={{
            clipPath: bodyClip,
            maskImage: skinMask,
            WebkitMaskImage: skinMask,
          }}
        />
      )}
    </>
  )
}
