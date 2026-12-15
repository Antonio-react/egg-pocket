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
      ? 'text-rose-600'
      : hygieneSoftWarning
        ? 'text-amber-700'
        : 'text-[#1e2438]'

  return (
    <span
      className={`flex items-center gap-2 font-mono text-xs ${className}`.trim()}
    >
      <PixelIcon name={meta.icon} className="h-4 w-4 shrink-0" />
      <span className="w-[5.25rem] shrink-0 font-bold text-[#1e2438]">
        {displayLabel}
      </span>
      <span
        role="progressbar"
        aria-label={displayLabel}
        aria-valuemin={MIN_NEED}
        aria-valuemax={MAX_NEED}
        aria-valuenow={clamped}
        aria-valuetext={valueText}
        className="relative block h-3.5 flex-1 overflow-hidden rounded-[2px] border-2 border-[#1e2438] bg-[#363d52] p-[1px]"
      >
        <span
          className={`block h-full transition-[width,background-color] duration-300 motion-reduce:transition-none ${NEED_BAR_FILL_CLASS[status]}`}
          style={{ width: `${clamped}%` }}
        />
      </span>
      {hygieneSoftWarning && (
        <span
          title="Empieza a ensuciarse"
          aria-hidden="true"
          className="inline-block h-2 w-2 shrink-0 rounded-full bg-amber-500"
        />
      )}
      {showValue && (
        <span
          className={`w-8 shrink-0 text-right font-bold tabular-nums ${valueColorClass}`}
        >
          {clamped}
        </span>
      )}
    </span>
  )
}
