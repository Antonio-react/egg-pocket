import type { ReactNode } from 'react'
import { useVisibleArea } from '../../hooks/useVisibleArea.ts'
import { SCREEN_BACKGROUND_CLASS } from './metadata.ts'

export interface ScreenFrameProps {
  children: ReactNode
}

/**
 * Marco de todas las pantallas del juego. Ocupa siempre la zona visible: si sale
 * el teclado del móvil, la pantalla se encoge y se coloca en el hueco que queda.
 *
 * El alto sale de los bordes de la ventana (`inset-0`) y no de `dvh`: en Android,
 * con la app instalada, `dvh` cuenta la barra del sistema al recargar y lo de abajo
 * queda tapado. Aquí solo sirve de tope, y con la app instalada no hace falta: el
 * iPhone no cuenta en `dvh` la franja de la hora y sobraría un hueco abajo.
 *
 * Las dos capas llevan el fondo: el iPhone pinta la franja de la hora con el color
 * del marco y, si no tiene, copia el de la primera pantalla y ya no lo cambia.
 */
export function ScreenFrame({ children }: ScreenFrameProps) {
  const area = useVisibleArea()

  return (
    <div
      className={`fixed inset-0 mx-auto w-full max-w-md ${SCREEN_BACKGROUND_CLASS}`}
    >
      <div
        className={`fixed inset-0 mx-auto max-h-dvh w-full max-w-md [@media(display-mode:standalone)]:max-h-none ${SCREEN_BACKGROUND_CLASS}`}
        style={area ?? undefined}
      >
        {children}
      </div>
      {/* Sombra detrás de la hora, que en el iPhone sale en blanco: sin ella no se lee
          con Oak ni de día. Donde no hay nada encima del juego, mide 0. */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-40 mx-auto h-[calc(env(safe-area-inset-top)*1.25)] max-w-md bg-linear-to-b from-black/25 to-transparent"
      />
    </div>
  )
}
