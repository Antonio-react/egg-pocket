import type { CareAction } from '../../game/types.ts'
import {
  CARE_ACTION_META,
  formatCooldown,
  RETRO_BUTTON_DISABLED_CLASS,
  RETRO_BUTTON_ENABLED_CLASS,
} from './metadata.ts'
import { PixelIcon } from './PixelIcon.tsx'

export interface CareActionButtonProps {
  action: CareAction
  cooldownMs?: number
  atMax?: boolean
  disabled?: boolean
  onClick?: () => void
  className?: string
}

/**
 * Botón vertical retro de una acción de cuidado (`Comer`, `Limpiar` o `Mimar`).
 * Se desactiva y atenúa si está en enfriamiento o si la necesidad ya está al 100 %.
 * Al 100 % no añade texto debajo, para que el botón no cambie de tamaño.
 */
export function CareActionButton({
  action,
  cooldownMs = 0,
  atMax = false,
  disabled = false,
  onClick,
  className = '',
}: CareActionButtonProps) {
  const meta = CARE_ACTION_META[action]
  const cooldownText = formatCooldown(cooldownMs)
  const isOnCooldown = cooldownText.length > 0
  const isDisabled = disabled || isOnCooldown || atMax

  const accessibleLabel = isOnCooldown
    ? `${meta.label}, disponible en ${cooldownText}`
    : atMax
      ? `${meta.label}, al máximo`
      : undefined

  return (
    <button
      type="button"
      disabled={isDisabled}
      onClick={onClick}
      aria-label={accessibleLabel}
      className={`font-pixel-body flex min-h-19 min-w-11 flex-col items-center justify-center px-2 ${
        // Con los minutos debajo, huecos más apretados para que el botón no crezca.
        isOnCooldown ? 'gap-0.5 pt-1 pb-1' : 'gap-1 pt-2.5 pb-3'
      } transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
        isDisabled ? RETRO_BUTTON_DISABLED_CLASS : RETRO_BUTTON_ENABLED_CLASS
      } ${className}`.trim()}
    >
      <PixelIcon
        name={meta.icon}
        className={`${isOnCooldown ? 'h-5.5 w-5.5' : 'h-7 w-7'} shrink-0 ${
          isDisabled ? 'opacity-50 grayscale-45' : ''
        }`.trim()}
      />
      <span className="text-[24px] leading-none">{meta.label}</span>
      {isOnCooldown ? (
        <span className="text-[18px] leading-none text-[#5a5b66] tabular-nums">
          {cooldownText}
        </span>
      ) : null}
    </button>
  )
}
