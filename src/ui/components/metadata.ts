import {
  HIGH_NEED_THRESHOLD,
  HYGIENE_WARNING_THRESHOLD,
  LOW_NEED_THRESHOLD,
  MAX_NEED,
  MIN_NEED,
} from '../../game/needs.ts'
import type { CareAction, Needs } from '../../game/types.ts'

/** Clave de cada necesidad mostrada en la interfaz. */
export type NeedKey = keyof Needs

/** Estado visual de una necesidad según los umbrales del juego. */
export type NeedStatus = 'critical' | 'normal' | 'high'

/** Iconos pixel art disponibles para barras y botones retro. */
export type PixelIconName = 'apple' | 'droplet' | 'heart' | 'flame'

/** Orden fijo de las necesidades en paneles y barras. */
export const NEED_ORDER: readonly NeedKey[] = [
  'satiety',
  'hygiene',
  'happiness',
]

/** Etiqueta en español e icono asociados a cada necesidad. */
export const NEED_META: Readonly<
  Record<NeedKey, { label: string; icon: PixelIconName }>
> = {
  satiety: { label: 'Saciedad', icon: 'apple' },
  hygiene: { label: 'Higiene', icon: 'droplet' },
  happiness: { label: 'Felicidad', icon: 'heart' },
}

/** Metadatos de cada acción de cuidado (etiqueta, necesidad asociada e icono). */
export const CARE_ACTION_META: Readonly<
  Record<CareAction, { label: string; need: NeedKey; icon: PixelIconName }>
> = {
  feed: { label: 'Comer', need: 'satiety', icon: 'apple' },
  clean: { label: 'Limpiar', need: 'hygiene', icon: 'droplet' },
  pet: { label: 'Mimar', need: 'happiness', icon: 'heart' },
}

/** Color de relleno de la barra según el semáforo de bienestar. */
export const NEED_BAR_FILL_CLASS: Readonly<Record<NeedStatus, string>> = {
  high: 'bg-emerald-500',
  normal: 'bg-amber-400',
  critical: 'bg-rose-500',
}

/** Marco retro compartido (borde oscuro + doble bisel interior claro). */
export const RETRO_FRAME_CLASS =
  'rounded-lg border-2 border-[#1e2438] bg-[#fcfbf7] text-[#1e2438] shadow-[0_2px_0_rgba(30,36,56,0.35),inset_0_0_0_2px_#ffffff,inset_0_0_0_3.5px_#cbd5e1]'

/** Estilos de botón retro habilitado. */
export const RETRO_BUTTON_ENABLED_CLASS =
  'border-2 border-[#1e2438] bg-[#fcfbf7] text-[#1e2438] shadow-[0_2px_0_#1e2438,inset_0_0_0_2px_#ffffff,inset_0_0_0_3px_#cbd5e1] hover:bg-[#f4f2e8] active:translate-y-0.5 active:shadow-none cursor-pointer'

/** Estilos de botón retro deshabilitado (enfriamiento, al máximo o bloqueado). */
export const RETRO_BUTTON_DISABLED_CLASS =
  'border-2 border-[#5c6273] bg-[#d8d5cd] text-[#5e6370] shadow-none cursor-not-allowed'

/** Acota el valor de una necesidad como entero entre 0 y 100. */
export function clampNeedValue(value: number): number {
  if (!Number.isFinite(value)) {
    return MIN_NEED
  }

  return Math.min(MAX_NEED, Math.max(MIN_NEED, Math.round(value)))
}

/** Devuelve el estado visual de una necesidad (`critical` < 25, `high` > 70, si no `normal`). */
export function getNeedStatus(value: number): NeedStatus {
  const clamped = clampNeedValue(value)

  if (clamped < LOW_NEED_THRESHOLD) {
    return 'critical'
  }

  if (clamped > HIGH_NEED_THRESHOLD) {
    return 'high'
  }

  return 'normal'
}

/** Indica si la higiene está por debajo del umbral de aviso visual suave (< 50). */
export function hasHygieneWarning(hygiene: number): boolean {
  return clampNeedValue(hygiene) < HYGIENE_WARNING_THRESHOLD
}

/** Indica si alguna de las tres necesidades está en nivel crítico (< 25). */
export function hasCriticalNeed(needs: Needs): boolean {
  return NEED_ORDER.some(
    (key) => clampNeedValue(needs[key]) < LOW_NEED_THRESHOLD,
  )
}

/**
 * Formatea el tiempo restante de enfriamiento de forma compacta en español
 * (`45 s` si queda menos de 1 minuto, `28 min` en el resto, o `''` si ya está listo).
 */
export function formatCooldown(remainingMs: number): string {
  if (!Number.isFinite(remainingMs) || remainingMs <= 0) {
    return ''
  }

  if (remainingMs < 60_000) {
    return `${Math.ceil(remainingMs / 1000)} s`
  }

  return `${Math.ceil(remainingMs / 60_000)} min`
}
