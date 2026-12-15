import { useState } from 'react'
import type { Needs } from '../../game/types.ts'
import { NeedBar } from './NeedBar.tsx'
import { hasCriticalNeed, NEED_ORDER, RETRO_FRAME_CLASS } from './metadata.ts'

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
 * Se pulsa todo el cuadro para facilitar el toque en móvil; cerrado avisa con «!» rojo si algo baja de 25.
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

  function handleToggle() {
    const nextOpen = !isOpen
    if (open === undefined) {
      setInternalOpen(nextOpen)
    }
    onToggle?.(nextOpen)
  }

  const accessibleLabel = isOpen
    ? `${name}, nivel ${level}. Ocultar barras de necesidades`
    : critical
      ? `${name}, nivel ${level}. Aviso: alguna necesidad está baja. Mostrar barras de necesidades`
      : `${name}, nivel ${level}. Mostrar barras de necesidades`

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-expanded={isOpen}
      aria-label={accessibleLabel}
      className={`min-h-11 w-full cursor-pointer px-3 py-2.5 text-left font-mono transition active:translate-y-[1px] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${RETRO_FRAME_CLASS} ${className}`.trim()}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="truncate text-sm font-bold tracking-wide uppercase">
          {name}
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          <span className="text-xs font-bold tabular-nums whitespace-nowrap">
            Nv. {level}
          </span>
          {!isOpen && critical && (
            <span
              aria-hidden="true"
              className="inline-flex h-5 min-w-5 items-center justify-center rounded-[2px] bg-rose-600 px-1 text-xs font-black text-white"
            >
              !
            </span>
          )}
          {!isOpen && (
            <span
              aria-hidden="true"
              className={`ml-0.5 text-[10px] leading-none text-[#475068] ${
                animated ? 'animate-ui-cursor-blink' : ''
              }`.trim()}
            >
              ▼
            </span>
          )}
        </span>
      </span>

      {isOpen && (
        <span className="mt-2.5 flex flex-col gap-2 border-t border-slate-200 pt-2">
          {NEED_ORDER.map((need) => (
            <NeedBar key={need} need={need} value={needs[need]} />
          ))}
          <span className="flex justify-end pt-0.5">
            <span
              aria-hidden="true"
              className="text-[10px] leading-none text-[#1e2438]"
            >
              ▲
            </span>
          </span>
        </span>
      )}
    </button>
  )
}
