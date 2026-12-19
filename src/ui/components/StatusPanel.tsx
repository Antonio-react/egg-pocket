import { useState } from 'react'
import type { Needs } from '../../game/types.ts'
import { NeedBar } from './NeedBar.tsx'
import {
  clampNeedValue,
  hasCriticalNeed,
  NEED_ORDER,
  RETRO_FRAME_CLASS,
} from './metadata.ts'

export interface StatusPanelProps {
  name: string
  level: number
  needs: Needs
  open?: boolean
  defaultOpen?: boolean
  onToggle?: (nextOpen: boolean) => void
  animated?: boolean
  className?: string
}

/**
 * Cuadro plegable retro con el nombre, el nivel y las tres barras de necesidades.
 * Cerrado ocupa solo lo que mide su contenido y avisa con «!» rojo parpadeante si algo baja de 25.
 */
export function StatusPanel({
  name,
  level,
  needs,
  open,
  defaultOpen = false,
  onToggle,
  animated = true,
  className = '',
}: StatusPanelProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen)
  const isOpen = open ?? internalOpen
  const critical = hasCriticalNeed(needs)
  const satiety = clampNeedValue(needs.satiety)
  const hygiene = clampNeedValue(needs.hygiene)
  const happiness = clampNeedValue(needs.happiness)

  function handleToggle() {
    const nextOpen = !isOpen
    if (open === undefined) {
      setInternalOpen(nextOpen)
    }
    onToggle?.(nextOpen)
  }

  const accessibleLabel = isOpen
    ? `${name}, nivel ${level}. Saciedad ${satiety}, higiene ${hygiene}, felicidad ${happiness}. Ocultar barras de necesidades`
    : critical
      ? `${name}, nivel ${level}. Aviso: alguna necesidad está baja. Mostrar barras de necesidades`
      : `${name}, nivel ${level}. Mostrar barras de necesidades`

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-expanded={isOpen}
      aria-label={accessibleLabel}
      className={`min-h-11 cursor-pointer px-3.5 py-2.5 text-left transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
        isOpen ? 'w-full' : 'w-fit max-w-full self-start'
      } ${RETRO_FRAME_CLASS} ${className}`.trim()}
    >
      <span className="flex items-center justify-between gap-[6px] min-[360px]:gap-3">
        <span className="font-pixel-title truncate text-[clamp(10px,calc(4.29vw_-_3.7px),13px)] leading-tight tracking-wide uppercase">
          {name}
        </span>
        <span className="flex shrink-0 items-center gap-1 min-[360px]:gap-2">
          <span className="font-pixel-title text-[clamp(10px,calc(4.29vw_-_3.7px),13px)] leading-tight whitespace-nowrap tabular-nums">
            Nv.{level}
          </span>
          {!isOpen && critical && (
            <span
              aria-hidden="true"
              className={`font-pixel-title text-[clamp(11px,calc(4.29vw_-_2.7px),14px)] leading-none text-[#b3261e] ${
                animated ? 'animate-ui-cursor-blink' : ''
              }`.trim()}
            >
              !
            </span>
          )}
          {!isOpen && (
            <svg
              viewBox="0 0 14 8"
              aria-hidden="true"
              className={`h-2 w-[14px] shrink-0 text-[#23263b] ${
                animated ? 'animate-ui-cursor-blink' : ''
              }`.trim()}
            >
              <polygon points="0,0 14,0 7,8" fill="currentColor" />
            </svg>
          )}
        </span>
      </span>

      {isOpen && (
        <span className="@container mt-2.5 flex flex-col gap-2 border-t-2 border-[#d9d2ba] pt-2">
          {NEED_ORDER.map((need) => (
            <NeedBar key={need} need={need} value={needs[need]} />
          ))}
          <span className="flex justify-end pt-0.5">
            <svg
              viewBox="0 0 14 8"
              aria-hidden="true"
              className={`h-2 w-[14px] shrink-0 text-[#23263b] ${
                animated ? 'animate-ui-cursor-blink' : ''
              }`.trim()}
            >
              <polygon points="7,0 14,8 0,8" fill="currentColor" />
            </svg>
          </span>
        </span>
      )}
    </button>
  )
}
