import type { CSSProperties } from 'react'
import type { CreaturePose, Stage } from '../../game/types.ts'
import { getCharmanderFlame, type CharmanderFlameSpec } from './metadata.ts'

export interface CharmanderSpriteProps {
  src: string
  alt: string
  pose: CreaturePose
  /** Fase evolutiva (por defecto 1, Charmander bebé). */
  stage?: Stage
  /** Recorte opcional de la llama (p. ej., poses de comer con sprite propio). */
  flameCut?: CharmanderFlameSpec
  isNight: boolean
  animated: boolean
}

const LAYER_CLASS =
  'pointer-events-none absolute inset-0 h-full w-full object-contain'

function isCurledPose(pose: CreaturePose): boolean {
  return (
    pose === 'sleeping' ||
    pose === 'sleeping-dirty' ||
    pose === 'peeking' ||
    pose === 'peeking-dirty'
  )
}

/** Luz tenue que la llama de Charmander/Charmeleon deja en el suelo de noche. */
export function FlameGroundLight({
  pose,
  stage = 1,
  animated,
}: {
  pose: CreaturePose
  stage?: Stage
  animated: boolean
}) {
  const curled = isCurledPose(pose)
  const positionClass =
    stage === 2
      ? curled
        ? 'top-[92%] left-[48%] h-[30%] w-[120%] bg-[radial-gradient(closest-side,rgba(255,150,65,0.34),rgba(255,135,50,0.2)_30%,rgba(255,120,40,0.08)_60%,transparent)]'
        : 'top-[93%] left-[83%] h-[17%] w-[84%] bg-[radial-gradient(closest-side,rgba(255,150,65,0.24),rgba(255,135,50,0.14)_30%,rgba(255,120,40,0.055)_60%,transparent)]'
      : curled
        ? 'top-[92%] left-[44%] h-[30%] w-[120%] bg-[radial-gradient(closest-side,rgba(255,150,65,0.34),rgba(255,135,50,0.2)_30%,rgba(255,120,40,0.08)_60%,transparent)]'
        : 'top-[93%] left-[80%] h-[17%] w-[84%] bg-[radial-gradient(closest-side,rgba(255,150,65,0.24),rgba(255,135,50,0.14)_30%,rgba(255,120,40,0.055)_60%,transparent)]'

  return (
    <div
      aria-hidden="true"
      data-testid="charmander-ground-light"
      className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 ${positionClass} ${
        animated ? 'animate-flame-light' : ''
      }`.trim()}
    />
  )
}

/**
 * Dibujo de Charmander separado en dos recortes del mismo sprite: la llama de la cola, que
 * sube y baja desde la punta, y el resto del cuerpo, que no se deforma. De noche, la llama
 * no se oscurece y aclara la piel que tiene cerca.
 */
export function CharmanderSprite({
  src,
  alt,
  pose,
  stage = 1,
  flameCut,
  isNight,
  animated,
}: CharmanderSpriteProps) {
  const {
    outline,
    bodyHole = outline,
    tip,
    light,
    tilt,
  } = flameCut ?? getCharmanderFlame(stage, pose)
  const flameClip = `polygon(${outline.join(', ')})`
  // Todo el dibujo menos la llama: rectángulo completo con el contorno de la llama como hueco.
  const bodyClip = `polygon(evenodd, 0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%, ${bodyHole.join(', ')}, ${bodyHole[0]}, 0% 0%)`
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
