import { useEffect, useState } from 'react'

/**
 * Alto de la parte de la pantalla que no tapa el teclado del móvil, en píxeles,
 * o `null` si todavía no ha cambiado.
 *
 * En iPhone, el teclado no encoge la página: la desplaza, y al cerrarse la deja
 * desplazada. Por eso también se vuelve arriba cada vez que cambia el alto.
 */
export function useVisibleHeight(): number | null {
  const [height, setHeight] = useState<number | null>(null)

  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) {
      return
    }

    function handleResize() {
      // Con la página ampliada con dos dedos, el alto visible no depende del teclado.
      if (viewport && viewport.scale === 1) {
        setHeight(Math.round(viewport.height))
      }
    }

    viewport.addEventListener('resize', handleResize)
    return () => viewport.removeEventListener('resize', handleResize)
  }, [])

  useEffect(() => {
    if (height === null) {
      return
    }

    window.scrollTo(0, 0)
    return () => window.scrollTo(0, 0)
  }, [height])

  return height
}
