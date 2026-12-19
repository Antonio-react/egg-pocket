import { createContext, useContext, useEffect, useState } from 'react'

/** Tiempo entre letra y letra, en milisegundos. */
const LETTER_DELAY_MS = 18

/**
 * `true` mientras la pantalla se funde: los textos esperan y empiezan a escribirse
 * cuando ya se ve la pantalla entera. Lo pone `ScreenFade`.
 */
export const TypewriterPauseContext = createContext(false)

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Escribe un texto letra a letra. `finish` lo muestra entero de golpe. */
export function useTypewriter(text: string) {
  // Se guarda también el texto: si cambia, se empieza de cero.
  const [typed, setTyped] = useState({ text, count: 0 })

  const paused = useContext(TypewriterPauseContext)

  const count = typed.text === text ? typed.count : 0
  const isDone = count >= text.length

  useEffect(() => {
    if (isDone || paused) {
      return
    }

    const reduced = prefersReducedMotion()
    const nextCount = reduced ? text.length : count + 1
    const timer = setTimeout(
      () => setTyped({ text, count: nextCount }),
      reduced ? 0 : LETTER_DELAY_MS,
    )

    return () => clearTimeout(timer)
  }, [text, count, isDone, paused])

  function finish() {
    setTyped({ text, count: text.length })
  }

  return { visibleText: text.slice(0, count), isDone, finish }
}
