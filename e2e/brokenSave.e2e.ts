import { expect } from '@playwright/test'
import type { SaveData } from '../src/game/types.ts'
import { test } from './installedApp.ts'
import { button, NEW_GAME, openGame } from './savedGame.ts'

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
