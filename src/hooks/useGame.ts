import { applyPlayerAction } from '../game/playerAction.ts'
import type { PlayerAction } from '../game/playerAction.ts'
import type { SaveRepository } from '../storage/SaveRepository.ts'
import { useNow } from './useNow.ts'
import { useSave } from './useSave.ts'

/**
 * Une pantallas, lógica y guardado. Las pantallas solo avisan de lo que hace el
 * jugador con `dispatch`; aquí se aplica con la lógica de `src/game/`, con la
 * hora de ese momento, y se guarda. Si la acción no cambia nada, no se guarda.
 */
export function useGame(repository: SaveRepository) {
  const { opened, error, updateSave } = useSave(repository)
  const { now, refresh } = useNow()

  function dispatch(action: PlayerAction) {
    if (opened === null) return
    const save = applyPlayerAction(opened.save, action, refresh())
    if (save !== opened.save) {
      updateSave(save)
    }
  }

  return { opened, error, now, refreshNow: refresh, dispatch }
}
