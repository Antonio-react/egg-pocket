import { type ReactNode, useEffect, useState } from 'react'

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
 * toques para que no se pulse nada a medio cambio.
 */
export function ScreenFade({ screenKey, children }: ScreenFadeProps) {
  // La pantalla a la vista y lo último que se pintó de ella, para seguir
  // enseñándolo mientras se oscurece aunque ya toque otra.
  const [shown, setShown] = useState({ key: screenKey, screen: children })
  const [fadingIn, setFadingIn] = useState(false)
  const leaving = screenKey !== shown.key

  if (!leaving && children !== shown.screen) {
    setShown({ key: screenKey, screen: children })
  }

  useEffect(() => {
    if (!leaving) return
    const id = setTimeout(() => {
      setShown((current) => ({ ...current, key: screenKey }))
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
    <>
      {leaving ? shown.screen : children}
      {(leaving || fadingIn) && (
        <div
          key={leaving ? 'out' : 'in'}
          aria-hidden="true"
          className={`fixed inset-0 z-50 bg-[#141416] ${
            leaving ? 'animate-screen-fade-out' : 'animate-screen-fade-in'
          }`}
        />
      )}
    </>
  )
}
