import { MAX_NEED, MIN_NEED } from '../../game/needs.ts'
import {
  clampNeedValue,
  getNeedStatus,
  hasHygieneWarning,
  NEED_BAR_FILL_CLASS,
  NEED_META,
  type NeedKey,
} from './metadata.ts'
import { PixelIcon } from './PixelIcon.tsx'

export interface NeedBarProps {
  need: NeedKey
  value: number
  label?: string
  showValue?: boolean
  className?: string
}

/**
 * Barra de progreso retro para una necesidad (`satiety`, `hygiene` o `happiness`).
 * Usa elementos en línea (`span`) para poder integrarse tanto suelta como dentro de botones.
 */
export function NeedBar({
  need,
  value,
  label,
  showValue = true,
  className = '',
}: NeedBarProps) {
  const meta = NEED_META[need]
  const displayLabel = label ?? meta.label
  const clamped = clampNeedValue(value)
  const status = getNeedStatus(clamped)
  const hygieneSoftWarning =
    need === 'hygiene' && hasHygieneWarning(clamped) && status !== 'critical'

  const valueText =
    status === 'critical'
      ? `${clamped} de ${MAX_NEED}, nivel crítico`
      : hygieneSoftWarning
        ? `${clamped} de ${MAX_NEED}, necesita limpieza`
        : `${clamped} de ${MAX_NEED}`

  const valueColorClass =
    status === 'critical'
      ? 'text-[#b3261e]'
      : hygieneSoftWarning
        ? 'text-[#9a6700]'
        : 'text-[#23263b]'

  return (
    <span
      className={`font-pixel-body flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[24px] leading-none text-[#23263b] ${className}`.trim()}
    >
      <PixelIcon name={meta.icon} className="h-4 w-4 shrink-0" />
      <span className="w-[5.5rem] shrink-0 text-[#23263b] @max-[280px]:w-auto @max-[280px]:flex-1">
        {displayLabel}
      </span>
      <span
        role="progressbar"
        aria-label={displayLabel}
        aria-valuemin={MIN_NEED}
        aria-valuemax={MAX_NEED}
        aria-valuenow={clamped}
        aria-valuetext={valueText}
        className="relative block h-[14px] flex-1 overflow-hidden @max-[280px]:order-last @max-[280px]:basis-full rounded-none border-[3px] border-[#23263b] bg-[#4b4e61]"
      >
        <span
          className={`transition-need-bar block h-full shadow-[inset_0_3px_0_0_rgba(255,255,255,0.4)] ${NEED_BAR_FILL_CLASS[status]}`}
          style={{ width: `${clamped}%` }}
        />
      </span>
      {hygieneSoftWarning && (
        <span
          title="Empieza a ensuciarse"
          aria-hidden="true"
          className="inline-block h-2 w-2 shrink-0 rounded-full bg-[#e8a91c]"
        />
      )}
      {showValue && (
        <span
          className={`w-9 shrink-0 text-right tabular-nums ${valueColorClass}`}
        >
          {clamped}
        </span>
      )}
    </span>
  )
}
