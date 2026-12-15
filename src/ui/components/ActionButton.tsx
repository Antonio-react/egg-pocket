import {
  formatCooldown,
  type PixelIconName,
  RETRO_BUTTON_DISABLED_CLASS,
  RETRO_BUTTON_ENABLED_CLASS,
} from './metadata.ts'
import { PixelIcon } from './PixelIcon.tsx'

export interface ActionButtonProps {
  label: string
  icon?: PixelIconName
  hint?: string
  cooldownMs?: number
  disabled?: boolean
  fullWidth?: boolean
  type?: 'button' | 'submit'
  onClick?: () => void
  className?: string
}

/**
 * Botón retro general para acciones principales («Dar calor», «¡Me lo quedo!», «Aceptar»).
 * Muestra el tiempo restante cuando está en enfriamiento y se desactiva automáticamente.
 */
export function ActionButton({
  label,
  icon,
  hint,
  cooldownMs = 0,
  disabled = false,
  fullWidth = true,
  type = 'button',
  onClick,
  className = '',
}: ActionButtonProps) {
  const cooldownText = formatCooldown(cooldownMs)
  const isOnCooldown = cooldownText.length > 0
  const isDisabled = disabled || isOnCooldown
  const secondaryText = isOnCooldown ? cooldownText : hint

  return (
    <button
      type={type}
      disabled={isDisabled}
      onClick={onClick}
      aria-label={
        isOnCooldown ? `${label}, disponible en ${cooldownText}` : undefined
      }
      className={`inline-flex min-h-12 min-w-11 items-center justify-center gap-2 rounded-lg px-4 py-2.5 font-mono text-sm font-bold transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
        fullWidth ? 'w-full' : ''
      } ${
        isDisabled ? RETRO_BUTTON_DISABLED_CLASS : RETRO_BUTTON_ENABLED_CLASS
      } ${className}`.trim()}
    >
      {icon && (
        <PixelIcon
          name={icon}
          className={`h-5 w-5 shrink-0 ${
            isDisabled ? 'opacity-50 grayscale-[45%]' : ''
          }`.trim()}
        />
      )}
      <span>{label}</span>
      {secondaryText && (
        <span className="text-xs font-semibold tabular-nums opacity-80">
          · {secondaryText}
        </span>
      )}
    </button>
  )
}
