import type { ReactNode } from 'react'
import { useVisibleArea } from '../../hooks/useVisibleArea.ts'
import { SCREEN_BACKGROUND_CLASS } from './metadata.ts'

/**
 * Solo en el iPhone con la app instalada: allí `inset-0` no cuenta la franja de la
 * hora y abajo sobraba una franja gris de ese mismo alto. `100vh` sí mide la pantalla
 * entera. El `transform` hace que los `fixed` de dentro (el fundido, el destello de
 * la eclosión) midan lo mismo que el juego y no dejen esa franja sin tapar.
 */
const IPHONE_FULL_HEIGHT_CLASS =
  '[@media(display-mode:standalone)]:supports-[-webkit-touch-callout:none]:min-h-screen [@media(display-mode:standalone)]:supports-[-webkit-touch-callout:none]:transform-[translateZ(0)]'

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
      className={`fixed inset-0 mx-auto w-full max-w-md ${SCREEN_BACKGROUND_CLASS} [@media(display-mode:standalone)]:supports-[-webkit-touch-callout:none]:bg-transparent`}
    >
      <div
        className={`fixed inset-0 mx-auto max-h-dvh w-full max-w-md [@media(display-mode:standalone)]:max-h-none ${area === null ? IPHONE_FULL_HEIGHT_CLASS : ''} ${SCREEN_BACKGROUND_CLASS} [@media(display-mode:standalone)]:supports-[-webkit-touch-callout:none]:bg-transparent`}
        style={area ?? undefined}
      >
        {children}
      </div>
    </div>
  )
}
