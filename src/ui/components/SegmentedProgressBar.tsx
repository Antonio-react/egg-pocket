export interface SegmentedProgressBarProps {
  /** Número de bloques encendidos. */
  filled: number
  /** Número total de bloques de la barra. */
  total?: number
  /** Etiqueta accesible para lectores de pantalla. */
  label?: string
  className?: string
}

function clampTotal(total: number): number {
  if (!Number.isFinite(total) || total < 1) {
    return 1
  }
  return Math.floor(total)
}

function clampFilled(filled: number, total: number): number {
  if (!Number.isFinite(filled)) {
    return 0
  }
  return Math.min(total, Math.max(0, Math.floor(filled)))
}

/**
 * Barra de progreso retro hecha de bloques independientes que se encienden uno a uno.
 * Distinta de `NeedBar`, pensada para pantallas de carga o actualización.
 */
export function SegmentedProgressBar({
  filled,
  total = 10,
  label = 'Progreso',
  className = '',
}: SegmentedProgressBarProps) {
  const safeTotal = clampTotal(total)
  const clampedFilled = clampFilled(filled, safeTotal)

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={safeTotal}
      aria-valuenow={clampedFilled}
      className={`flex gap-[3px] border-[3px] border-[#fbf7e9] bg-[#161438] p-[4px] ${className}`.trim()}
    >
      {Array.from({ length: safeTotal }, (_, index) => {
        const isLit = index < clampedFilled
        return (
          <span
            key={index}
            aria-hidden="true"
            data-filled={isLit}
            className={`h-[14px] flex-1 ${
              isLit
                ? 'bg-[#ffd23f] shadow-[inset_0_3px_0_0_#fff0a6,inset_0_-3px_0_0_#d49b1a]'
                : 'bg-[#312e63]'
            }`}
          />
        )
      })}
    </div>
  )
}
