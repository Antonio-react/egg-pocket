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
 * queda tapado. Aquí solo sirve de tope.
 */
export function ScreenFrame({ children }: ScreenFrameProps) {
  const area = useVisibleArea()

  return (
    <div
      className={`fixed inset-0 mx-auto w-full max-w-md ${SCREEN_BACKGROUND_CLASS}`}
    >
      <div
        className="fixed inset-0 mx-auto max-h-dvh w-full max-w-md"
        style={area ?? undefined}
      >
        {children}
      </div>
    </div>
  )
}
