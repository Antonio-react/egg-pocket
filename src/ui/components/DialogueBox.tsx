import type { ReactNode } from 'react'
import { RETRO_FRAME_CLASS } from './metadata.ts'

export interface DialogueBoxProps {
  children: ReactNode
  showIndicator?: boolean
  animatedIndicator?: boolean
  onClick?: () => void
  ariaLabel?: string
  className?: string
}

/**
 * Caja de diálogo estilo Pokémon clásico con doble borde oscuro.
 * Si recibe `onClick`, actúa como botón táctil de al menos 44 px para avanzar el diálogo.
 */
export function DialogueBox({
  children,
  showIndicator = true,
  animatedIndicator = false,
  onClick,
  ariaLabel,
  className = '',
}: DialogueBoxProps) {
  const baseClass =
    `relative min-h-[4.75rem] w-full px-4 py-3 pr-7 font-mono text-sm leading-relaxed ${RETRO_FRAME_CLASS} ${className}`.trim()

  const indicator = showIndicator ? (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute right-2.5 bottom-2 text-[10px] leading-none text-[#475068] ${
        animatedIndicator ? 'animate-ui-cursor-blink' : ''
      }`.trim()}
    >
      ▼
    </span>
  ) : null

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel}
        className={`min-h-11 cursor-pointer text-left transition active:translate-y-[1px] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${baseClass}`}
      >
        <span className="block">{children}</span>
        {indicator}
      </button>
    )
  }

  return (
    <div role="status" aria-live="polite" className={baseClass}>
      <div>{children}</div>
      {indicator}
    </div>
  )
}
