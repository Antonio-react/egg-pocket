import { useEffect, useState } from 'react'

/** Trozo de la pantalla que se ve, en píxeles. */
export interface VisibleArea {
  top: number
  height: number
}

/**
 * Trozo de la pantalla que no tapa el teclado del móvil, o `null` si todavía no
 * ha cambiado.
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
