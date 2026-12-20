import { type ReactNode, useContext, useEffect, useRef, useState } from 'react'
import { TypewriterPauseContext } from '../../hooks/useTypewriter.ts'

/** Lo que tarda la pantalla que se va en fundirse a negro. */
export const SCREEN_FADE_OUT_MS = 500

/** Lo que tarda la pantalla nueva en aparecer desde negro. */
export const SCREEN_FADE_IN_MS = 700

export interface ScreenFadeProps {
  /** Nombre de la pantalla que toca: al cambiar, se funde a negro y aparece la nueva. */
  screenKey: string
  children: ReactNode
}

/**
 * Cambia de pantalla con un fundido a negro en lugar de saltar de golpe. Mientras
 * la pantalla vieja se oscurece sigue a la vista tal como estaba; el velo tapa los
 * toques para que no se pulse nada a medio cambio. Los textos no empiezan a
 * escribirse hasta que la pantalla nueva se ve entera.
 */
export function ScreenFade({ screenKey, children }: ScreenFadeProps) {
  // La pantalla que está a la vista: cambia al terminar de oscurecerse.
  const [shownKey, setShownKey] = useState(screenKey)
  const [fadingIn, setFadingIn] = useState(false)
  const leaving = screenKey !== shownKey
  // Lo último que se pintó de esa pantalla, para seguir enseñándolo mientras se
  // oscurece aunque ya toque otra. Va en un ref y no en el estado: guardarlo en el
  // estado obligaba a pintar dos veces cada segundo, con cada tic del reloj.
  const lastScreen = useRef(children)
  const parentPaused = useContext(TypewriterPauseContext)

  useEffect(() => {
    if (!leaving) lastScreen.current = children
  })

  useEffect(() => {
    if (!leaving) return
    const id = setTimeout(() => {
      setShownKey(screenKey)
      setFadingIn(true)
    }, SCREEN_FADE_OUT_MS)
    return () => clearTimeout(id)
  }, [leaving, screenKey])

  useEffect(() => {
    if (!fadingIn) return
    const id = setTimeout(() => setFadingIn(false), SCREEN_FADE_IN_MS)
    return () => clearTimeout(id)
  }, [fadingIn])

  return (
    <TypewriterPauseContext value={parentPaused || leaving || fadingIn}>
      {/* A propósito: mientras se oscurece se enseña lo último que se pintó, sin actualizarlo. */}
      {/* oxlint-disable-next-line react/refs */}
      {leaving ? lastScreen.current : children}
      {(leaving || fadingIn) && (
        <div
          key={leaving ? 'out' : 'in'}
          aria-hidden="true"
          className={`fixed inset-0 z-50 bg-[#141416] ${
            leaving ? 'animate-screen-fade-out' : 'animate-screen-fade-in'
          }`}
        />
      )}
    </TypewriterPauseContext>
  )
}
