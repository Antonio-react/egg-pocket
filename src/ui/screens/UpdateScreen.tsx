import { useEffect, useRef, useState } from 'react'
import { useThemeColor } from '../../hooks/useThemeColor.ts'
import { PokeballSpinner, SegmentedProgressBar } from '../components/index.ts'
import { BOTTOM_BAR_CLASS } from './metadata.ts'

/** Mismo azul marino que el `background_color` del manifest y la intro (#93). */
export const UPDATE_BACKGROUND_COLOR = '#1d1b47'

/** Total de bloques de la barra decorativa. */
export const UPDATE_TOTAL_BLOCKS = 10

/** Tiempo entre un bloque y el siguiente (10 × 180 ms = 1,8 s). */
export const UPDATE_STEP_MS = 180

/** Pausa mostrando «¡Listo!» antes de entrar al juego (total: 2,65 s). */
export const UPDATE_READY_MS = 850

/** Duración estática cuando el sistema pide reducir movimiento. */
export const UPDATE_REDUCED_MOTION_MS = 1800

function prefersReducedMotion(): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return false
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export interface UpdateScreenProps {
  /** Se llama una sola vez al terminar o cuando el jugador toca para saltar. */
  onComplete: () => void
}

/**
 * Pantalla retro que avisa de que EggPocket se ha actualizado a una versión nueva.
 * La barra es decorativa: cuando aparece, el código nuevo ya está cargado.
 */
export function UpdateScreen({ onComplete }: UpdateScreenProps) {
  useThemeColor(UPDATE_BACKGROUND_COLOR)

  const [reducedMotion] = useState(prefersReducedMotion)
  const [filled, setFilled] = useState(0)
  const completedRef = useRef(false)
  const onCompleteRef = useRef(onComplete)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  function finish() {
    if (completedRef.current) return
    completedRef.current = true
    onCompleteRef.current()
  }

  useEffect(() => {
    if (reducedMotion) {
      const id = window.setTimeout(finish, UPDATE_REDUCED_MOTION_MS)
      return () => window.clearTimeout(id)
    }

    if (filled < UPDATE_TOTAL_BLOCKS) {
      const id = window.setTimeout(
        () => setFilled((current) => current + 1),
        UPDATE_STEP_MS,
      )
      return () => window.clearTimeout(id)
    }

    const id = window.setTimeout(finish, UPDATE_READY_MS)
    return () => window.clearTimeout(id)
  }, [filled, reducedMotion])

  const isReady = !reducedMotion && filled >= UPDATE_TOTAL_BLOCKS
  const message = isReady ? '¡Listo!' : 'Actualizando EggPocket…'

  return (
    <main
      className={`relative mx-auto flex h-full w-full max-w-md flex-col items-center justify-center bg-[#1d1b47] @container-size ${BOTTOM_BAR_CLASS} pt-[calc(1rem+env(safe-area-inset-top))]`}
    >
      {/* Toque en cualquier punto para saltar, dejando libres los 8 px de arriba en iPhone. */}
      <button
        type="button"
        onClick={finish}
        aria-label="Saltar pantalla de actualización"
        className="fixed inset-0 top-2 z-10 cursor-pointer bg-transparent"
      />

      <div className="pointer-events-none flex w-full flex-col items-center gap-6">
        <PokeballSpinner
          spinning={!reducedMotion && !isReady}
          className="aspect-square w-[clamp(5.5rem,26cqw,7rem)]"
        />

        <p
          role="status"
          aria-live="polite"
          className="font-pixel-body min-h-[1.3em] text-center text-[clamp(24px,7.5cqw,32px)] leading-tight text-[#fbf7e9]"
        >
          {message}
        </p>

        {!reducedMotion && (
          <SegmentedProgressBar
            filled={filled}
            total={UPDATE_TOTAL_BLOCKS}
            label="Progreso de la actualización"
            className="w-[min(72cqw,16rem)]"
          />
        )}
      </div>
    </main>
  )
}
