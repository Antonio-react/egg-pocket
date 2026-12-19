import { useCallback, useEffect, useState } from 'react'
import type { Timestamp } from '../game/types.ts'

/**
 * Hora actual que se refresca cada `intervalMs`, solo para redibujar la pantalla:
 * el estado del juego se calcula a partir de ella, no se guarda con temporizadores.
 * `refresh` la pone al día en el acto y la devuelve, para usarla al pulsar un botón.
 */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])

  const refresh = useCallback((): Timestamp => {
    const current = Date.now()
    setNow(current)
    return current
  }, [])

  return { now, refresh }
}
