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
 * Caja de diálogo estilo Pokémon clásico con borde oscuro y marco interior beige.
 * Si recibe `onClick`, actúa como botón táctil y muestra por defecto el triángulo para avanzar.
 */
export function DialogueBox({
  children,
  showIndicator,
  animatedIndicator,
  onClick,
  ariaLabel,
  className = '',
}: DialogueBoxProps) {
  const hasIndicator = showIndicator ?? Boolean(onClick)
  const shouldAnimate = animatedIndicator ?? Boolean(onClick)

  const baseClass =
    `font-pixel-body relative min-h-[5rem] w-full px-4 py-3 text-[24px] leading-[1.15] ${
      hasIndicator ? 'pr-9' : ''
    } ${RETRO_FRAME_CLASS} ${className}`.trim()

  const indicator = hasIndicator ? (
    <svg
      viewBox="0 0 14 8"
      aria-hidden="true"
      className={`pointer-events-none absolute right-3 bottom-2.5 h-2 w-[14px] text-[#23263b] ${
        shouldAnimate ? 'animate-ui-cursor-blink' : ''
      }`.trim()}
    >
      <polygon points="0,0 14,0 7,8" fill="currentColor" />
    </svg>
  ) : null

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel}
        className={`min-h-11 cursor-pointer text-left transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${baseClass}`}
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
