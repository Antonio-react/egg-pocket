import { useTypewriter } from '../../hooks/useTypewriter.ts'
import { RETRO_FRAME_CLASS } from './metadata.ts'

export interface CarePromptBarProps {
  message: string
  className?: string
}

/**
 * Cuadro retro que ocupa el lugar de la barra de botones durante las animaciones
 * de cuidar (Limpiar y Mimar). Escribe el mensaje letra a letra igual que
 * `DialogueBox`, sin botón y con relleno contenido para no desplazar el paisaje.
 */
export function CarePromptBar({ message, className = '' }: CarePromptBarProps) {
  const { visibleText, isDone, finish } = useTypewriter(message)

  return (
    <div
      role="status"
      aria-live="polite"
      onClick={isDone ? undefined : finish}
      className={`font-pixel-body flex h-full w-full items-center px-4 py-1.5 text-[24px] leading-[1.12] ${RETRO_FRAME_CLASS} ${className}`.trim()}
    >
      <p className="min-w-0 flex-1">
        <span className="sr-only">{message}</span>
        <span aria-hidden="true">
          {visibleText}
          <span className="invisible">{message.slice(visibleText.length)}</span>
        </span>
      </p>
    </div>
  )
}
