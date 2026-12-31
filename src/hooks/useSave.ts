import { useCallback, useEffect, useRef, useState } from 'react'
import { fixFutureTimes } from '../game/clock.ts'
import { registerVisit } from '../game/startScreen.ts'
import type { SaveData, Timestamp } from '../game/types.ts'
import { StaleSaveError } from '../storage/SaveRepository.ts'
import type { SaveRepository } from '../storage/SaveRepository.ts'

/** Partida cargada y momento en el que se abrió. */
interface OpenedSave {
  save: SaveData
  openedAt: Timestamp
}

/**
 * Carga la partida al abrir el juego y guarda lo que le pasa `useGame`. Si otra
 * pestaña ha guardado, pasa a la partida nueva en lugar de pisarla con la suya.
 */
export function useSave(repository: SaveRepository) {
  const [opened, setOpened] = useState<OpenedSave | null>(null)
  const [error, setError] = useState<unknown>(null)
  // La partida más nueva, sin esperar a que se pinte: de aquí parte cada acción.
  const latestSave = useRef<SaveData | null>(null)

  /** Cambia a la partida que ha guardado otra pestaña, sin apuntar otra visita. */
  const reload = useCallback(async () => {
    try {
      const save = await repository.load()
      latestSave.current = save
      setOpened((current) => current && { ...current, save })
    } catch (reason) {
      setError(reason)
    }
  }, [repository])

  /** Si otra pestaña se ha adelantado, su partida es la buena; lo demás es un error. */
  const handleFailure = useCallback(
    (reason: unknown) => {
      if (reason instanceof StaleSaveError) void reload()
      else setError(reason)
    },
    [reload],
  )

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
        latestSave.current = save
        setOpened({ save, openedAt })

        if (save !== stored) {
          await repository.save(save)
        }
      } catch (reason) {
        if (!cancelled) {
          handleFailure(reason)
        }
      }
    }

    void open()

    return () => {
      cancelled = true
    }
  }, [repository, handleFailure])

  useEffect(
    () => repository.subscribe(() => void reload()),
    [repository, reload],
  )

  function updateSave(save: SaveData) {
    setOpened((current) => current && { ...current, save })
    repository.save(save).catch(handleFailure)
  }

  return { opened, error, latestSave, updateSave }
}
