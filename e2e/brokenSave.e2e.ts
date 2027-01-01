import { expect } from '@playwright/test'
import { createCreature, hatchCreature } from '../src/game/creature.ts'
import { HATCH_DURATION_MS } from '../src/game/egg.ts'
import type { SaveData } from '../src/game/types.ts'
import { test } from './installedApp.ts'
import { button, NEW_GAME, openGame, playing } from './savedGame.ts'

// La regla no depende del tamaño: basta con un iPhone y un Android.
test.skip(
  ({ viewport }) => (viewport?.width ?? 0) < 400,
  'Ya se prueba en el grande',
)

test('con la criatura guardada a medias empieza de cero, también al recargar', async ({
  page,
}) => {
  // Los tipos no dejan crear esta partida, pero en el móvil puede estar estropeada.
  const broken = { ...NEW_GAME, playerName: 'Ana', creature: {} } as SaveData
  await openGame(page, broken)
  await expect(button(page, /Soy Oak/)).toBeVisible()

  await page.reload()
  await expect(button(page, /Soy Oak/)).toBeVisible()
})

test('una partida de antes de las barras de entrenamiento se abre igual', async ({
  page,
}) => {
  const now = new Date('2026-06-15T12:00:00+02:00').getTime()
  await page.clock.setFixedTime(now)
  const egg = createCreature('c1', 'squirtle', now - HATCH_DURATION_MS)
  const creature = { ...hatchCreature(egg, now), level: 12 }
  // Tal como está guardada hoy en los móviles: sin `trainingXp`.
  const old = playing({ ...creature, trainingXp: undefined! }, now)
  await openGame(page, old)

  await expect(button(page, /^Comer/)).toBeVisible()
  await expect(button(page, /Squirtle/)).toContainText('12')
})
