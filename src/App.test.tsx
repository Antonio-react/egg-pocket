import { useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App.tsx'
import { createCreature } from './game/creature.ts'
import type { SaveData } from './game/types.ts'
import { UnsupportedVersionError } from './storage/SaveRepository.ts'
import type { SaveRepository } from './storage/SaveRepository.ts'

const NOW = new Date(2026, 5, 15, 12).getTime()

/** La partida que había al abrir y, detrás, cómo va quedando mientras se juega. */
const game = vi.hoisted(() => ({
  saves: [] as SaveData[],
  error: null as unknown,
}))

// Sin navegador no se ejecutan los efectos, así que la partida se da ya cargada.
vi.mock('./hooks/useGame.ts', () => ({
  useGame: () => {
    const [index, setIndex] = useState(0)
    // Pasa a la siguiente sin cerrar el juego, como cuando el jugador hace algo.
    if (index < game.saves.length - 1) setIndex(index + 1)
    return {
      opened: { save: game.saves[index], openedAt: NOW },
      error: game.error,
      now: NOW,
      refreshNow: () => NOW,
      dispatch: () => true,
    }
  },
}))

const repository: SaveRepository = {
  load: () => Promise.reject(new Error('no se usa al pintar')),
  save: () => Promise.reject(new Error('no se usa al pintar')),
}

const EMPTY: SaveData = {
  version: 1,
  playerName: null,
  lastVisitAt: null,
  creature: null,
}
const NAMED: SaveData = { ...EMPTY, playerName: 'Ana' }
const PLAYING: SaveData = {
  ...NAMED,
  lastVisitAt: NOW,
  creature: createCreature('c1', 'squirtle', NOW),
}

beforeEach(() => {
  game.error = null
})

/** Abre la versión `v2` del juego, tras haber visto `seenVersion`. */
function openGame(seenVersion: string | null, saves: SaveData[]): string {
  game.saves = saves
  return renderToStaticMarkup(
    <App
      repository={repository}
      versionStore={{
        getSeenVersion: () => seenVersion,
        setSeenVersion: () => {},
      }}
      appVersion="v2"
    />,
  )
}

/** Dice si, tras jugar esas partidas, se ve la actualización. */
function showsUpdate(seenVersion: string | null, saves: SaveData[]): boolean {
  return openGame(seenVersion, saves).includes('Actualizando EggPocket…')
}

describe('cuándo sale la pantalla de actualización', () => {
  it.each([
    ['al instalar el juego', null, [EMPTY]],
    ['al poner el nombre en una partida nueva', null, [EMPTY, NAMED]],
    ['al elegir el primer huevo', null, [EMPTY, NAMED, PLAYING]],
    ['si se abrió antes sin llegar a jugar', 'v1', [EMPTY]],
    ['si se abrió antes sin jugar y ahora se empieza', 'v1', [EMPTY, NAMED]],
    ['si no hay nada nuevo', 'v2', [PLAYING]],
  ])('no sale %s', (_case, seenVersion, saves) => {
    expect(showsUpdate(seenVersion, saves)).toBe(false)
  })

  it.each([
    ['si el juego ha cambiado', 'v1'],
    ['a quien ya jugaba antes de que existiera esta pantalla', null],
  ])('sale %s', (_case, seenVersion) => {
    expect(showsUpdate(seenVersion, [PLAYING])).toBe(true)
  })
})

describe('si falla la partida', () => {
  it.each([
    [
      'al guardar',
      new Error('Sin espacio'),
      'No se ha podido abrir o guardar la partida.',
    ],
    [
      'por ser de una versión posterior',
      new UnsupportedVersionError(),
      'Hay una versión nueva del juego.',
    ],
  ])('avisa %s', (_case, error, message) => {
    game.error = error

    expect(openGame('v2', [PLAYING])).toContain(message)
  })
})
