import { RETRO_BUTTON_ENABLED_CLASS, RETRO_FRAME_CLASS } from './metadata.ts'

export interface CarePromptBarProps {
  message: string
  /** Etiqueta del botón accesible para hacer la acción sin arrastrar (opcional). */
  actionLabel?: string
  actionDisabled?: boolean
  onAction?: () => void
  className?: string
}

/**
 * Cuadro retro que ocupa el lugar de la barra de botones durante las animaciones
 * de cuidar (Comer, Limpiar y Mimar) para explicar qué hacer sin desplazar el paisaje.
 */
export function CarePromptBar({
  message,
  actionLabel,
  actionDisabled = false,
  onAction,
  className = '',
}: CarePromptBarProps) {
  const showButton = Boolean(actionLabel && onAction && !actionDisabled)

  return (
    <div
      role="status"
      aria-live="polite"
      className={`font-pixel-body flex h-full w-full items-center justify-between gap-2 px-3 py-1.5 sm:gap-2.5 sm:px-3.5 sm:py-2 ${RETRO_FRAME_CLASS} ${className}`.trim()}
    >
      <p className="min-w-0 flex-1 text-[18px] leading-[1.05] sm:text-[22px] sm:leading-[1.1]">
        {message}
      </p>
      {showButton ? (
        <button
          type="button"
          onClick={onAction}
          className={`font-pixel-body flex min-h-11 min-w-11 shrink-0 items-center justify-center px-2.5 pb-1 text-[18px] leading-none transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:px-3 sm:text-[20px] ${RETRO_BUTTON_ENABLED_CLASS}`}
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  )
}
