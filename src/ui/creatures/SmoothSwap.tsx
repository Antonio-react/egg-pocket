import { type ReactNode, useEffect, useRef, useState } from 'react'

/** Tope de espera por si un dibujo nuevo no llega a cargarse. */
const MAX_HOLD_MS = 600
/** Fotogramas de margen entre tener el dibujo listo y verlo pintado. */
const HOLD_FRAMES = 3
/** Casi invisible: con 0 el navegador no lo pintaría hasta enseñarlo. */
const WAITING_OPACITY = 0.01

export interface SmoothSwapProps {
  /** Qué se está viendo. Al cambiar, `children` sustituye a lo de antes. */
  swapKey: string
  /** Clase de cada capa: las dos tienen que ocupar el mismo sitio. */
  layerClassName: string
  children: ReactNode
}

interface SwapLayer {
  readonly key: string
  readonly node: ReactNode
}

/**
 * Cambia un dibujo por otro sin que parpadee. Un `<img>` recién puesto tarda unos
 * fotogramas en pintarse aunque ya esté descargado, y en ese rato no se vería nada.
 * Por eso lo nuevo se pinta primero sin que se vea y, cuando está listo, sustituye
 * a lo anterior en el mismo fotograma.
 */
export function SmoothSwap({
  swapKey,
  layerClassName,
  children,
}: SmoothSwapProps) {
  const [current, setCurrent] = useState<SwapLayer>({
    key: swapKey,
    node: children,
  })
  const [leaving, setLeaving] = useState<SwapLayer | null>(null)
  const currentRef = useRef<HTMLDivElement>(null)

  if (current.key !== swapKey) setLeaving(current)
  if (current.key !== swapKey || current.node !== children) {
    setCurrent({ key: swapKey, node: children })
  }

  useEffect(() => {
    if (leaving === null) return
    let frameId = 0
    const finish = () => setLeaving(null)
    const waitFrames = (left: number) => {
      if (left === 0) finish()
      else frameId = requestAnimationFrame(() => waitFrames(left - 1))
    }
    let cancelled = false
    const images = [...(currentRef.current?.querySelectorAll('img') ?? [])]
    void Promise.allSettled(images.map((image) => image.decode())).then(() => {
      if (!cancelled) waitFrames(HOLD_FRAMES)
    })
    const timeoutId = window.setTimeout(finish, MAX_HOLD_MS)
    return () => {
      cancelled = true
      cancelAnimationFrame(frameId)
      window.clearTimeout(timeoutId)
    }
  }, [leaving])

  const waiting = leaving !== null && leaving.key !== current.key

  return (
    <>
      <div
        key={current.key}
        ref={currentRef}
        className={layerClassName}
        style={waiting ? { opacity: WAITING_OPACITY } : undefined}
      >
        {current.node}
      </div>
      {waiting ? (
        <div
          key={leaving.key}
          aria-hidden="true"
          data-leaving="true"
          className={`pointer-events-none z-10 ${layerClassName}`}
        >
          {leaving.node}
        </div>
      ) : null}
    </>
  )
}
