import {
  formatClock,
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
  /** Si se da, el botón desactivado se puede tocar (por ejemplo, para explicar por qué no funciona). */
  onDisabledClick?: () => void
  className?: string
}

/**
 * Botón retro general para acciones principales («Dar calor», «¡Te elijo a ti!», «Aceptar»).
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
  onDisabledClick,
  className = '',
}: ActionButtonProps) {
  const cooldownText = formatCooldown(cooldownMs)
  const isOnCooldown = cooldownText.length > 0
  const isDisabled = disabled || isOnCooldown
  // En pantalla, como un cronómetro; el lector de pantalla lo dice en minutos.
  const secondaryText = isOnCooldown ? formatClock(cooldownMs) : hint
  // Desactivado pero tocable: `aria-disabled` en lugar de `disabled`, que bloquearía el toque.
  const tappableWhenDisabled = isDisabled && onDisabledClick !== undefined

  return (
    <button
      type={type}
      disabled={isDisabled && !tappableWhenDisabled}
      aria-disabled={tappableWhenDisabled ? true : undefined}
      onClick={isDisabled ? onDisabledClick : onClick}
      aria-label={
        isOnCooldown ? `${label}, disponible en ${cooldownText}` : undefined
      }
      className={`font-pixel-body inline-flex min-h-12 min-w-11 items-center justify-center gap-2 px-4 pt-2.5 pb-3 text-[24px] leading-none max-[374px]:min-h-11 max-[374px]:pt-1.5 max-[374px]:pb-2 max-[374px]:text-[22px] transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
        fullWidth ? 'w-full' : ''
      } ${
        isDisabled ? RETRO_BUTTON_DISABLED_CLASS : RETRO_BUTTON_ENABLED_CLASS
      } ${className}`.trim()}
    >
      {icon && (
        <PixelIcon
          name={icon}
          className={`h-6 w-6 shrink-0 ${
            isDisabled ? 'opacity-50 grayscale-45' : ''
          }`.trim()}
        />
      )}
      <span>{label}</span>
      {secondaryText && (
        <span className="text-[18px] leading-none tabular-nums opacity-85">
          · {secondaryText}
        </span>
      )}
    </button>
  )
}
