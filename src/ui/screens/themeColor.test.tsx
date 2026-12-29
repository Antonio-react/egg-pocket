import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createCreature, hatchCreature } from '../../game/creature.ts'
import { createEgg, HATCH_DURATION_MS } from '../../game/egg.ts'
import type { SpeciesId } from '../../game/types.ts'
import { SKY_COLORS, SKY_TOP_COLORS } from '../backgrounds/assets.ts'
import { EggScreen } from './EggScreen.tsx'
import { INTRO_SKY_COLOR } from '../intro/drawIntro.ts'
import { ErrorScreen } from './ErrorScreen.tsx'
import { HomeScreen } from './HomeScreen.tsx'
import { IntroScreen } from './IntroScreen.tsx'
import { SCREEN_BACKGROUND_CLASS, SCREEN_BACKGROUND_COLOR } from './metadata.ts'
import oakSource from './OakScene.tsx?raw'
import { LAB_TOP_COLOR, OakScene } from './OakScene.tsx'
import { UPDATE_BACKGROUND_COLOR, UpdateScreen } from './UpdateScreen.tsx'

const useThemeColor = vi.hoisted(() => vi.fn<(color: string) => void>())
vi.mock('../../hooks/useThemeColor.ts', () => ({ useThemeColor }))

const SPECIES: SpeciesId[] = ['bulbasaur', 'charmander', 'squirtle']

const sources = import.meta.glob<string>('./*Screen.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
})

/** Hora local del 18 de diciembre de 2026: a las 17 es por la tarde. */
function at(hour: number): number {
  return new Date(2026, 11, 18, hour).getTime()
}

describe('color de la franja de la hora en Android', () => {
  beforeEach(() => useThemeColor.mockClear())

  it.each(SPECIES)('en la casa de %s sigue al cielo de cada momento', (id) => {
    for (const [hour, moment] of [
      [12, 'day'],
      [17, 'afternoon'],
      [23, 'night'],
    ] as const) {
      const now = at(hour)
      const creature = hatchCreature(
        createCreature('c1', id, now - HATCH_DURATION_MS),
        now,
      )
      renderToStaticMarkup(
        <HomeScreen
          creature={creature}
          now={now}
          justHatched={false}
          onCareAction={() => {}}
        />,
      )

      expect(useThemeColor).toHaveBeenLastCalledWith(SKY_TOP_COLORS[id][moment])
    }
  })

  it.each(SPECIES)('con el huevo de %s siempre es de noche', (id) => {
    const now = at(12)
    renderToStaticMarkup(
      <EggScreen
        species={id}
        egg={createEgg(now)}
        now={now}
        onWarm={() => {}}
        onHatch={() => {}}
      />,
    )

    expect(useThemeColor).toHaveBeenLastCalledWith(SKY_TOP_COLORS[id].night)
  })

  it('con Oak es el color de arriba de su laboratorio', () => {
    renderToStaticMarkup(<OakScene />)

    expect(useThemeColor).toHaveBeenLastCalledWith(LAB_TOP_COLOR)
    expect(oakSource).toContain(`bg-[linear-gradient(${LAB_TOP_COLOR},`)
  })

  it('en la pantalla de actualización es el azul marino del icono', () => {
    renderToStaticMarkup(<UpdateScreen onComplete={() => {}} />)

    expect(useThemeColor).toHaveBeenLastCalledWith(UPDATE_BACKGROUND_COLOR)
  })

  it('en la intro es el de arriba de su cielo', () => {
    renderToStaticMarkup(<IntroScreen onComplete={() => {}} />)

    expect(useThemeColor).toHaveBeenLastCalledWith(INTRO_SKY_COLOR)
  })

  // Sin el suyo, se quedaba con el color de la pantalla anterior.
  it('en la pantalla de error es su gris', () => {
    renderToStaticMarkup(<ErrorScreen message="No se ha podido guardar." />)

    expect(useThemeColor).toHaveBeenLastCalledWith(SCREEN_BACKGROUND_COLOR)
    expect(SCREEN_BACKGROUND_CLASS).toBe(`bg-[${SCREEN_BACKGROUND_COLOR}]`)
  })

  // Que el color sea el bueno lo mira `e2e/themeColor.e2e.ts`. En las pantallas
  // de Oak lo pone `OakScene`.
  it.each(Object.entries(sources))('%s pone su color', (_, source) => {
    expect(source).toMatch(/useThemeColor\(|<OakScene/)
  })

  it('de día no hay filtro: es el color del cielo tal cual', () => {
    for (const id of SPECIES) {
      expect(SKY_TOP_COLORS[id].day).toBe(SKY_COLORS[id])
    }
  })
})
