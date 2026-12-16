import type { ReactNode } from 'react'
import { useTypewriter } from '../../hooks/useTypewriter.ts'
import { RETRO_FRAME_CLASS } from './metadata.ts'

export interface DialogueBoxProps {
  children: ReactNode
  showIndicator?: boolean
  animatedIndicator?: boolean
  onClick?: () => void
  /** Los toques valen en toda la pantalla, salvo en lo que tenga `z-10` (botones, campos...). */
  tapAnywhere?: boolean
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
  tapAnywhere = false,
  ariaLabel,
  className = '',
}: DialogueBoxProps) {
  const text = typeof children === 'string' ? children : ''
  const { visibleText, isDone, finish } = useTypewriter(text)

  const hasIndicator = showIndicator ?? Boolean(onClick)
  const shouldAnimate = animatedIndicator ?? Boolean(onClick)

  const baseClass =
    `font-pixel-body relative min-h-[5rem] w-full px-4 py-3 text-[24px] leading-[1.15] ${
      hasIndicator ? 'pr-9' : ''
    } ${RETRO_FRAME_CLASS} ${className}`.trim()

  // El texto entero ocupa su sitio desde el principio, para que la caja no crezca al escribir.
  const content =
    text === '' ? (
      children
    ) : (
      <>
        <span className="sr-only">{text}</span>
        <span aria-hidden="true">
          {visibleText}
          <span className="invisible">{text.slice(visibleText.length)}</span>
        </span>
      </>
    )

  const indicator = hasIndicator ? (
    <svg
      viewBox="0 0 14 8"
      aria-hidden="true"
      className={`pointer-events-none absolute right-3 bottom-2.5 h-2 w-[14px] text-[#23263b] ${
        shouldAnimate ? 'animate-ui-cursor-blink' : ''
      } ${isDone ? '' : 'invisible'}`.trim()}
    >
      <polygon points="0,0 14,0 7,8" fill="currentColor" />
    </svg>
  ) : null

  if (onClick) {
    return (
      <button
        type="button"
        onClick={isDone ? onClick : finish}
        aria-label={ariaLabel}
        className={`min-h-11 cursor-pointer text-left transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${tapAnywhere ? 'after:fixed after:inset-0' : ''} ${baseClass}`}
      >
        <span className="block">{content}</span>
        {indicator}
      </button>
    )
  }

  return (
    <div
      role="status"
      aria-live="polite"
      onClick={isDone ? undefined : finish}
      className={`${tapAnywhere && !isDone ? 'after:fixed after:inset-0' : ''} ${baseClass}`.trim()}
    >
      <div>{content}</div>
      {indicator}
    </div>
  )
}
