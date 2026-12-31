import { useEffect, useState } from 'react'
import { fixFutureTimes } from '../game/clock.ts'
import { registerVisit } from '../game/startScreen.ts'
import type { SaveData, Timestamp } from '../game/types.ts'
import type { SaveRepository } from '../storage/SaveRepository.ts'

/** Partida cargada y momento en el que se abrió. */
interface OpenedSave {
  save: SaveData
  openedAt: Timestamp
}

/** Carga la partida al abrir el juego y guarda lo que le pasa `useGame`. */
export function useSave(repository: SaveRepository) {
  const [opened, setOpened] = useState<OpenedSave | null>(null)
  const [error, setError] = useState<unknown>(null)

  useEffect(() => {
    let cancelled = false

    async function open() {
      try {
        const stored = await repository.load()
        if (cancelled) {
          return
        }

        const openedAt = Date.now()
        const save = registerVisit(fixFutureTimes(stored, openedAt), openedAt)
        setOpened({ save, openedAt })

        if (save !== stored) {
          await repository.save(save)
        }
      } catch (reason) {
        if (!cancelled) {
          setError(reason)
        }
      }
    }

    void open()

    return () => {
      cancelled = true
    }
  }, [repository])

  function updateSave(save: SaveData) {
    setOpened((current) => current && { ...current, save })
    repository.save(save).catch(setError)
  }

  return { opened, error, updateSave }
}
