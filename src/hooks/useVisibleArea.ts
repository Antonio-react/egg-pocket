import { useEffect, useState } from 'react'

/** Trozo de la pantalla que se ve, en píxeles. */
export interface VisibleArea {
  top: number
  height: number
}

/** Ningún teclado mide menos; lo que falte por debajo de esto es una barra del móvil. */
const MIN_KEYBOARD_HEIGHT = 100

/**
 * Trozo de la pantalla que no tapa el teclado del móvil, o `null` si no hay teclado.
 *
 * En iPhone, el teclado no encoge la página: la tapa y desplaza lo que se ve.
 * Por eso hace falta saber dónde empieza la zona visible, además de su alto.
 */
export function useVisibleArea(): VisibleArea | null {
  const [area, setArea] = useState<VisibleArea | null>(null)

  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) {
      return
    }

    let lastHeight = viewport.height

    function update() {
      // Con la página ampliada con dos dedos, la zona visible no depende del teclado.
      if (!viewport || viewport.scale !== 1) {
        return
      }

      const top = Math.max(0, Math.round(viewport.offsetTop))
      const height = Math.round(viewport.height)

      // Al cerrarse el teclado, el iPhone puede dejar la página desplazada.
      if (viewport.height > lastHeight) {
        window.scrollTo(0, 0)
      }
      lastHeight = viewport.height

      // Sin teclado mandan los bordes de la ventana: con la app instalada, el iPhone
      // no cuenta aquí la franja de la hora y sobraría un hueco abajo.
      const hidden = document.documentElement.clientHeight - height
      if (top === 0 && hidden < MIN_KEYBOARD_HEIGHT) {
        setArea(null)
        return
      }

      setArea((current) =>
        current?.top === top && current.height === height
          ? current
          : { top, height },
      )
    }

    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    return () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
    }
  }, [])

  return area
}
