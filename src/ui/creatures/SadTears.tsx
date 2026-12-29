import type { SpeciesId, Stage, TimeOfDay } from '../../game/types.ts'
import { getCreatureTearsPosition, type TearEyeSpec } from './metadata.ts'

export interface SadTearsProps {
  species: SpeciesId
  stage: Stage
  timeOfDay?: TimeOfDay
}

function EyeTear({ eye, side }: { eye: TearEyeSpec; side: 'left' | 'right' }) {
  const { x, y, width, dropLength } = eye
  const halfW = width / 2
  const dropX = side === 'left' ? x - halfW * 0.65 : x + halfW * 0.65
  const dropTipY = y + dropLength

  return (
    <g>
      {/* Brillo de agua acumulado en el borde inferior del ojo */}
      <path
        d={`M ${x - halfW} ${y} Q ${x} ${y + halfW * 0.62} ${x + halfW} ${y} Q ${x} ${y + halfW * 0.25} ${x - halfW} ${y} Z`}
        fill="rgba(210, 240, 255, 0.9)"
        stroke="#4f89ad"
        strokeWidth="0.55"
        strokeLinejoin="round"
      />
      {/* Reguero/gota cayendo por la mejilla en estilo anime */}
      <path
        d={`M ${dropX - halfW * 0.24} ${y + halfW * 0.1} Q ${dropX - halfW * 0.45} ${y + dropLength * 0.55} ${dropX} ${dropTipY} Q ${dropX + halfW * 0.45} ${y + dropLength * 0.55} ${dropX + halfW * 0.24} ${y + halfW * 0.1} Z`}
        fill="rgba(205, 238, 255, 0.88)"
        stroke="#4f89ad"
        strokeWidth="0.5"
        strokeLinejoin="round"
      />
      <ellipse
        cx={dropX - halfW * 0.08}
        cy={y + dropLength * 0.62}
        rx={Math.max(0.5, halfW * 0.12)}
        ry={Math.max(0.9, dropLength * 0.16)}
        fill="#ffffff"
        opacity="0.95"
      />
    </g>
  )
}

/**
 * Lágrimas anime SVG reutilizables para las evoluciones compuestas por capas.
 * No se usan en los bebés (fase 1), que conservan sus sprites completos.
 */
export function SadTears({ species, stage, timeOfDay = 'day' }: SadTearsProps) {
  const tears = getCreatureTearsPosition(species, stage)
  if (tears === null) {
    return null
  }

  const nightFilterClass =
    timeOfDay === 'night' ? 'brightness-[0.82] saturate-[0.92]' : ''

  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      data-layer="creature-tears"
      className={`pointer-events-none absolute inset-0 h-full w-full overflow-visible ${nightFilterClass}`.trim()}
    >
      <EyeTear eye={tears.leftEye} side="left" />
      <EyeTear eye={tears.rightEye} side="right" />
    </svg>
  )
}
