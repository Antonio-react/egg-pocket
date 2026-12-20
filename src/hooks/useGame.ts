import { useEffect, useRef } from 'react'
import { applyPlayerAction } from '../game/playerAction.ts'
import type { PlayerAction } from '../game/playerAction.ts'
import type { SaveData, Timestamp } from '../game/types.ts'
import type { SaveRepository } from '../storage/SaveRepository.ts'
import { useNow } from './useNow.ts'
import { useSave } from './useSave.ts'

/**
 * Aplica una acción sobre la última partida y, si cambia, la apunta como última
 * y la guarda. Leer siempre de `latest` (y no de la partida del último dibujo)
 * hace que dos acciones seguidas se encadenen sin que la segunda pise a la primera.
 * Devuelve si la acción ha cambiado la partida.
 */
export function runPlayerAction(
  latest: { current: SaveData | null },
  action: PlayerAction,
  now: Timestamp,
  persist: (save: SaveData) => void,
): boolean {
  if (latest.current === null) return false
  const save = applyPlayerAction(latest.current, action, now)
  if (save === latest.current) return false
  latest.current = save
  persist(save)
  return true
}

/**
 * Une pantallas, lógica y guardado. Las pantallas solo avisan de lo que hace el
 * jugador con `dispatch`; aquí se aplica con la lógica de `src/game/`, con la
 * hora de ese momento, y se guarda. Si la acción no cambia nada, no se guarda.
 */
export function useGame(repository: SaveRepository) {
  const { opened, error, updateSave } = useSave(repository)
  const { now, refresh } = useNow()
  const latestSave = useRef<SaveData | null>(null)

  // Al cargar la partida, es la última. Después solo la cambia `dispatch`.
  useEffect(() => {
    if (opened !== null && latestSave.current === null) {
      latestSave.current = opened.save
    }
  }, [opened])

  /** Aplica la acción del jugador. Devuelve si ha cambiado la partida. */
  function dispatch(action: PlayerAction): boolean {
    return runPlayerAction(latestSave, action, refresh(), updateSave)
  }

  return { opened, error, now, refreshNow: refresh, dispatch }
}
