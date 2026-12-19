import { MAX_NEED } from '../../game/needs.ts'
import type { CareAction, Needs } from '../../game/types.ts'
import { CareActionButton } from './CareActionButton.tsx'
import { CARE_ACTION_META } from './metadata.ts'

const CARE_ACTIONS: readonly CareAction[] = ['feed', 'clean', 'pet']

export interface CareActionBarProps {
  needs: Needs
  petCooldownMs?: number
  disabled?: boolean
  onAction: (action: CareAction) => void
  className?: string
}

/** Barra inferior de 3 columnas con los botones de «Comer», «Limpiar» y «Mimar». */
export function CareActionBar({
  needs,
  petCooldownMs = 0,
  disabled = false,
  onAction,
  className = '',
}: CareActionBarProps) {
  return (
    <div
      role="group"
      aria-label="Acciones de cuidado"
      className={`grid grid-cols-3 gap-2.5 ${className}`.trim()}
    >
      {CARE_ACTIONS.map((action) => {
        const needKey = CARE_ACTION_META[action].need
        return (
          <CareActionButton
            key={action}
            action={action}
            // Mimar siempre se puede: solo espera sus 30 minutos.
            atMax={action !== 'pet' && needs[needKey] >= MAX_NEED}
            cooldownMs={action === 'pet' ? petCooldownMs : 0}
            disabled={disabled}
            onClick={() => onAction(action)}
          />
        )
      })}
    </div>
  )
}
