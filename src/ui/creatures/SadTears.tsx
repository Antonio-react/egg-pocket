import { useId } from 'react'
import type { SpeciesId, Stage, TimeOfDay } from '../../game/types.ts'
import { getCreatureTearsPosition, type TearEyeSpec } from './metadata.ts'

export interface SadTearsProps {
  species: SpeciesId
  stage: Stage
  timeOfDay?: TimeOfDay
}

interface EyeTearProps {
  eye: TearEyeSpec
  side: 'left' | 'right'
  gradientId: string
}

/**
 * Dibuja la lágrima transparente con borde blanco al estilo de los tres bebés:
 * menisco acuoso a lo ancho del borde inferior del ojo, hilo que cae por la
 * esquina exterior y gota redondeada con brillo.
 */
function EyeTear({ eye, side, gradientId }: EyeTearProps) {
  const { x0, x1, y, dropLength, looseDrop } = eye
  const dir = side === 'left' ? -1 : 1
  const outerX = side === 'left' ? x0 : x1
  const innerX = side === 'left' ? x1 : x0
  const width = x1 - x0
  const midX = (x0 + x1) / 2

  // Proporción de menisco y gota según el ancho del ojo (el izquierdo se ve en escorzo).
  const poolDepth = side === 'left' ? 1.15 : 1.55
  const poolTopDip = side === 'left' ? 0.35 : 0.45
  const dropCenterX = outerX - dir * (side === 'left' ? -0.15 : 0.35)
  const dropBottomY = y + dropLength
  const bulbRadius = side === 'left' ? 0.85 : 1.12
  const bulbCenterY = dropBottomY - bulbRadius
  const neckY = y + poolDepth + 0.35
  const neckHalfW = side === 'left' ? 0.42 : 0.56
  const shoulderX = outerX - dir * Math.min(width * 0.28, 1.8)

  // Una sola silueta continua: menisco + cuello + gota redonda.
  const tearPath = [
    `M ${innerX} ${y - 0.15}`,
    `Q ${midX} ${y + poolTopDip} ${outerX} ${y - 0.1}`,
    `C ${outerX + dir * 0.45} ${y + 0.45} ${outerX + dir * 0.55} ${y + 1.05} ${dropCenterX + dir * neckHalfW} ${neckY}`,
    `C ${dropCenterX + dir * (neckHalfW * 0.72)} ${bulbCenterY - bulbRadius * 0.75} ${dropCenterX + dir * (bulbRadius * 1.12)} ${bulbCenterY - bulbRadius * 0.15} ${dropCenterX + dir * bulbRadius} ${bulbCenterY + bulbRadius * 0.22}`,
    `A ${bulbRadius} ${bulbRadius * 0.92} 0 0 ${side === 'left' ? 0 : 1} ${dropCenterX - dir * bulbRadius} ${bulbCenterY + bulbRadius * 0.18}`,
    `C ${dropCenterX - dir * (bulbRadius * 0.98)} ${bulbCenterY - bulbRadius * 0.45} ${dropCenterX - dir * (neckHalfW * 0.85)} ${bulbCenterY - bulbRadius * 1.25} ${dropCenterX - dir * neckHalfW} ${neckY}`,
    `Q ${shoulderX} ${y + poolDepth + 0.25} ${midX} ${y + poolDepth}`,
    `Q ${innerX + dir * (width * 0.25)} ${y + poolDepth - 0.2} ${innerX} ${y + 0.35}`,
    `Z`,
  ].join(' ')

  // Arco de brillo en el borde superior del menisco acuoso.
  const poolHighlight = `M ${innerX + dir * Math.min(width * 0.16, 0.9)} ${y + 0.35} Q ${midX} ${y + poolTopDip + 0.4} ${outerX - dir * 0.15} ${y + 0.28}`

  const looseScale = looseDrop?.scale ?? 1
  const looseCx = outerX + (looseDrop?.dx ?? 0)
  const looseCy = dropBottomY + (looseDrop?.dy ?? 0)
  const lr = 0.72 * looseScale
  const loosePath = [
    `M ${looseCx + 0.22 * looseScale} ${looseCy - 1.55 * looseScale}`,
    `C ${looseCx + 0.65 * looseScale} ${looseCy - 0.75 * looseScale} ${looseCx + lr * 1.05} ${looseCy - 0.1 * looseScale} ${looseCx + lr} ${looseCy + 0.25 * looseScale}`,
    `A ${lr} ${lr * 0.95} 0 1 1 ${looseCx - lr} ${looseCy + 0.15 * looseScale}`,
    `C ${looseCx - lr * 0.95} ${looseCy - 0.45 * looseScale} ${looseCx - 0.2 * looseScale} ${looseCy - 0.95 * looseScale} ${looseCx + 0.22 * looseScale} ${looseCy - 1.55 * looseScale}`,
    `Z`,
  ].join(' ')

  return (
    <g>
      {/* Sombra sutil bajo el agua para que el borde blanco destaque sin contorno oscuro. */}
      <path
        d={tearPath}
        transform="translate(0 0.22)"
        fill="none"
        stroke="rgba(30, 58, 68, 0.22)"
        strokeWidth="0.5"
        strokeLinejoin="round"
      />
      <path
        d={tearPath}
        fill={`url(#${gradientId})`}
        stroke="rgba(255, 255, 255, 0.92)"
        strokeWidth="0.45"
        strokeLinejoin="round"
      />
      <path
        d={poolHighlight}
        fill="none"
        stroke="rgba(255, 255, 255, 0.92)"
        strokeWidth="0.34"
        strokeLinecap="round"
      />
      {/* Reflejo especular dentro de la gota redonda. */}
      <ellipse
        cx={dropCenterX + dir * (bulbRadius * 0.28)}
        cy={bulbCenterY + bulbRadius * 0.28}
        rx={bulbRadius * 0.34}
        ry={bulbRadius * 0.48}
        fill="rgba(255, 255, 255, 0.92)"
      />
      {looseDrop ? (
        <g>
          <path
            d={loosePath}
            transform="translate(0 0.2)"
            fill="none"
            stroke="rgba(30, 58, 68, 0.22)"
            strokeWidth="0.42"
            strokeLinejoin="round"
          />
          <path
            d={loosePath}
            fill={`url(#${gradientId})`}
            stroke="rgba(255, 255, 255, 0.92)"
            strokeWidth="0.4"
            strokeLinejoin="round"
          />
          <ellipse
            cx={looseCx - 0.16 * looseScale}
            cy={looseCy + 0.16 * looseScale}
            rx={0.22 * looseScale}
            ry={0.34 * looseScale}
            fill="rgba(255, 255, 255, 0.92)"
          />
        </g>
      ) : null}
    </g>
  )
}

/**
 * Lágrimas anime SVG reutilizables para las evoluciones compuestas por capas.
 * Replican el aspecto de los tres bebés: agua transparente con borde blanco,
 * menisco a lo ancho del ojo, gota redonda en la esquina exterior y gota suelta.
 */
export function SadTears({ species, stage, timeOfDay = 'day' }: SadTearsProps) {
  const tears = getCreatureTearsPosition(species, stage)
  const rawId = useId()
  if (tears === null) {
    return null
  }

  const gradientId = `sad-tear-water-${rawId.replaceAll(':', '')}`
  const nightFilterClass =
    timeOfDay === 'night' ? 'brightness-[0.82] saturate-[0.92]' : ''

  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      data-layer="creature-tears"
      className={`pointer-events-none absolute inset-0 h-full w-full overflow-visible ${nightFilterClass}`.trim()}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(235, 250, 255, 0.28)" />
          <stop offset="65%" stopColor="rgba(225, 248, 255, 0.36)" />
          <stop offset="100%" stopColor="rgba(255, 255, 255, 0.48)" />
        </linearGradient>
      </defs>
      <EyeTear eye={tears.leftEye} side="left" gradientId={gradientId} />
      <EyeTear eye={tears.rightEye} side="right" gradientId={gradientId} />
    </svg>
  )
}
