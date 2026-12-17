import type { ReactNode } from 'react'
import { useVisibleArea } from '../../hooks/useVisibleArea.ts'
import { SCREEN_BACKGROUND_CLASS } from './metadata.ts'

export interface ScreenFrameProps {
  children: ReactNode
}

/**
 * Marco de todas las pantallas del juego. Ocupa siempre la zona visible: si sale
 * el teclado del móvil, la pantalla se encoge y se coloca en el hueco que queda.
 */
export function ScreenFrame({ children }: ScreenFrameProps) {
  const area = useVisibleArea()

  return (
    <div className={`mx-auto h-dvh w-full max-w-md ${SCREEN_BACKGROUND_CLASS}`}>
      <div
        className="fixed inset-x-0 top-0 mx-auto h-dvh w-full max-w-md"
        style={area ?? undefined}
      >
        {children}
      </div>
    </div>
  )
}
