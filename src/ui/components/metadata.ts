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
  high: 'bg-[#3fae5a]',
  normal: 'bg-[#e8a91c]',
  critical: 'bg-[#d9453d]',
}

/** Marco retro compartido (borde de 4 px, esquinas de 6 px y marco interior beige). */
export const RETRO_FRAME_CLASS =
  'rounded-[6px] border-4 border-[#66666d] bg-[#fbf7e9] text-[#23263b] shadow-[inset_0_0_0_3px_#fbf7e9,inset_0_0_0_6px_#d9d2ba]'

/**
 * Clases del cuadro de diálogo: letra, relleno y marco. Las usan `DialogueBox` y
 * las copias invisibles de `DialogueSlot`, para que las dos midan lo mismo.
 * Con flecha deja sitio a la derecha (`pr-9`).
 */
export function getDialogueBoxClass(
  hasIndicator: boolean,
  className = '',
): string {
  return `font-pixel-body relative min-h-[5rem] w-full px-4 py-3 text-[24px] leading-[1.15] ${
    hasIndicator ? 'pr-9' : ''
  } ${RETRO_FRAME_CLASS} ${className}`.trim()
}

/**
 * Lo que hacen todos los botones al pulsarlos: encogerse un poco, como si se
 * hundieran; con «reducir movimiento», no. Se hunden deprisa (75 ms) y vuelven más
 * despacio (200 ms): así se ve aunque el toque sea muy corto. Suelta solo se usa en
 * los botones sin marco, como el de la música de la intro.
 */
export const BUTTON_PRESS_CLASS =
  'active:scale-92 motion-reduce:active:scale-100 duration-200 ease-out active:duration-75 cursor-pointer'

/** Estilos de botón retro habilitado con franja beige inferior tipo tecla. */
export const RETRO_BUTTON_ENABLED_CLASS = `rounded-[6px] border-4 border-[#66666d] bg-[#fbf7e9] text-[#23263b] shadow-[inset_0_-5px_0_0_#d9d2ba] hover:bg-[#f6f1df] ${BUTTON_PRESS_CLASS}`

/** Estilos de botón retro deshabilitado (enfriamiento, al máximo o bloqueado). */
export const RETRO_BUTTON_DISABLED_CLASS =
  'rounded-[6px] border-4 border-[#66666d] bg-[#cfcabb] text-[#5a5b66] shadow-none cursor-not-allowed'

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
 * Escribe el tiempo como un cronómetro, `mm:ss`. Los segundos se redondean hacia
 * arriba, para que `00:00` solo salga cuando ya no falta nada.
 */
export function formatClock(remainingMs: number): string {
  const totalSeconds =
    Number.isFinite(remainingMs) && remainingMs > 0
      ? Math.ceil(remainingMs / 1000)
      : 0
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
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
