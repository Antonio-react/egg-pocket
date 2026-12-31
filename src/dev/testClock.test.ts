import { describe, expect, it, vi } from 'vitest'
import { createCreature, hatchCreature } from '../game/creature.ts'
import { getCurrentNeeds } from '../game/needs.ts'
import { getTimeOfDay } from '../game/timeOfDay.ts'
import type { SaveData } from '../game/types.ts'
import type { SaveRepository } from '../storage/SaveRepository.ts'
import {
  createOffsetRepository,
  getClockOffset,
  getNextMoment,
  parseTestMoment,
  TEST_MOMENTS,
} from './testClock.ts'

const HOUR = 60 * 60 * 1000

describe('hora de la página de pruebas', () => {
  it('solo acepta los tres momentos; con otra cosa, la hora real', () => {
    for (const moment of TEST_MOMENTS) {
      expect(parseTestMoment(moment)).toBe(moment)
    }
    expect(parseTestMoment('otra')).toBeNull()
    expect(parseTestMoment('')).toBeNull()
    expect(parseTestMoment(null)).toBeNull()
  })

  it('el botón pasa de día a tarde, de tarde a noche y vuelve a día', () => {
    expect(getNextMoment('day')).toBe('afternoon')
    expect(getNextMoment('afternoon')).toBe('night')
    expect(getNextMoment('night')).toBe('day')
  })

  it('acierta el momento en cualquier mes y a cualquier hora real', () => {
    for (let month = 0; month < 12; month += 1) {
      for (let hour = 0; hour < 24; hour += 1) {
        const now = new Date(2026, month, 15, hour, 37).getTime()
        for (const moment of TEST_MOMENTS) {
          expect(getTimeOfDay(now + getClockOffset(moment, now))).toBe(moment)
        }
      }
    }
  })

  function memoryRepository(initial: SaveData) {
    let stored = initial
    const repository: SaveRepository = {
      load: () => Promise.resolve(stored),
      save: (data) => {
        stored = data
        return Promise.resolve()
      },
      subscribe: () => () => {},
    }
    return { repository, read: () => stored }
  }

  it('cambiar la hora no gasta las barras, y al guardar queda la hora real', async () => {
    const now = new Date(2026, 0, 15, 15).getTime()
    const save: SaveData = {
      version: 1,
      playerName: 'Ana',
      lastVisitAt: now - HOUR,
      creature: hatchCreature(
        createCreature('c1', 'bulbasaur', now - 3 * HOUR),
        now - 2 * HOUR,
      ),
    }

    for (const moment of TEST_MOMENTS) {
      const { repository, read } = memoryRepository(save)
      const offset = getClockOffset(moment, now)
      const shifted = createOffsetRepository(repository, offset)
      const opened = await shifted.load()

      expect(opened.creature).not.toBeNull()
      expect(
        opened.creature && getCurrentNeeds(opened.creature.needs, now + offset),
      ).toEqual(save.creature && getCurrentNeeds(save.creature.needs, now))

      await shifted.save(opened)
      expect(read()).toEqual(save)
    }
  })

  it('también avisa si otra pestaña cambia la partida', () => {
    const stop = vi.fn<() => void>()
    const subscribe = vi.fn<SaveRepository['subscribe']>(() => stop)
    const repository: SaveRepository = {
      load: () => Promise.reject(new Error('no se usa')),
      save: () => Promise.reject(new Error('no se usa')),
      subscribe,
    }
    const onChange = vi.fn<() => void>()

    createOffsetRepository(repository, HOUR).subscribe(onChange)()

    subscribe.mock.calls[0][0]()
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(stop).toHaveBeenCalledTimes(1)
  })
})
