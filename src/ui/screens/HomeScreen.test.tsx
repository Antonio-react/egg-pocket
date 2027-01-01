import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createCreature, hatchCreature } from '../../game/creature.ts'
import { HATCH_DURATION_MS } from '../../game/egg.ts'
import type { Creature } from '../../game/types.ts'
import { HomeScreen } from './HomeScreen.tsx'
import { BOTTOM_BAR_CLASS } from './metadata.ts'

/** Hora local del 18 de diciembre de 2026. */
function at(hour: number): number {
  return new Date(2026, 11, 18, hour).getTime()
}

const DAY = at(12)
const NIGHT = at(23)

/** Squirtle recién nacido en `now`. */
function newborn(now: number): Creature {
  const chosen = createCreature('c1', 'squirtle', now - HATCH_DURATION_MS)
  return hatchCreature(chosen, now)
}

function renderHome(
  creature: Creature,
  now: number,
  justHatched = false,
): string {
  return renderToStaticMarkup(
    <HomeScreen
      creature={creature}
      now={now}
      justHatched={justHatched}
      onCareAction={() => {}}
    />,
  )
}

describe('HomeScreen', () => {
  it('enseña el nombre, el nivel y los botones de cuidar', () => {
    const markup = renderHome(newborn(DAY), DAY)

    expect(markup).toContain('Squirtle, nivel 1')
    expect(markup).toContain('aria-label="Acciones de cuidado"')
    expect(markup).toContain('Comer')
    expect(markup).toContain('Limpiar')
    expect(markup).toContain('Mimar')
  })

  it('con la app instalada, los botones no quedan pegados al borde de abajo', () => {
    expect(renderHome(newborn(DAY), DAY)).toContain(BOTTOM_BAR_CLASS)
  })

  it('el cuadro del nombre queda por debajo de la hora del iPhone', () => {
    expect(renderHome(newborn(DAY), DAY)).toContain(
      'pt-[calc(0.75rem+env(safe-area-inset-top)*1.4)]',
    )
  })

  it('el cuadro sale abierto justo después de la eclosión y cerrado si no', () => {
    expect(renderHome(newborn(DAY), DAY, true)).toContain(
      'aria-expanded="true"',
    )
    expect(renderHome(newborn(DAY), DAY, false)).toContain(
      'aria-expanded="false"',
    )
  })

  it('de día está despierta y no hace falta tocarla', () => {
    const markup = renderHome(newborn(DAY), DAY)

    expect(markup).toContain('data-pose="normal"')
    expect(markup).not.toContain('Despertar a Squirtle')
  })

  it('de noche duerme y se puede tocar para despertarla', () => {
    const markup = renderHome(newborn(NIGHT), NIGHT)

    expect(markup).toContain('data-pose="sleeping"')
    expect(markup).toContain('aria-label="Despertar a Squirtle"')
  })

  it('si acaba de nacer de noche, sigue despierta toda la sesión', () => {
    const creature = newborn(NIGHT)
    // Recién llegada a casa y dos horas después, sin cerrar el juego.
    for (const now of [NIGHT, NIGHT + 2 * 60 * 60 * 1000]) {
      const markup = renderHome(creature, now, true)

      expect(markup).not.toContain('data-pose="sleeping"')
      expect(markup).not.toContain('Despertar a Squirtle')
      expect(markup).toContain('data-time-of-day="night"')
    }
  })

  it('el paisaje sigue la hora real', () => {
    expect(renderHome(newborn(NIGHT), NIGHT)).toContain(
      'data-time-of-day="night"',
    )
    expect(renderHome(newborn(DAY), DAY)).toContain('data-time-of-day="day"')
  })

  it('«Mimar» espera 30 minutos después de un mimo', () => {
    const creature = newborn(DAY)
    const petted = {
      ...creature,
      needs: { ...creature.needs, happiness: 50, lastPettedAt: DAY },
    }

    expect(renderHome(petted, DAY + 60_000)).toContain(
      'Mimar, disponible en 29 min',
    )
  })

  it('comer y limpiar se desactivan al 100 %, pero mimar siempre se puede', () => {
    const creature = newborn(DAY)
    const full = {
      ...creature,
      needs: { ...creature.needs, satiety: 100, hygiene: 100, happiness: 100 },
    }
    const markup = renderHome(full, DAY)

    expect(markup).toContain('Comer, al máximo')
    expect(markup).toContain('Limpiar, al máximo')
    expect(markup).not.toContain('Mimar, al máximo')
  })

  it('recién nacida tiene restos de cáscara en el suelo hasta que se la limpia', () => {
    const creature = newborn(DAY)
    const cleaned = {
      ...creature,
      needs: { ...creature.needs, hygiene: 100 },
    }

    expect(renderHome(creature, DAY)).toContain('data-accent="eggshell"')
    expect(renderHome(cleaned, DAY)).not.toContain('data-accent="eggshell"')
  })

  it('muestra la cara de hambre sin lágrimas al bajar solo la saciedad (limpia y sucia)', () => {
    const creature = newborn(DAY)
    const hungryClean = {
      ...creature,
      needs: { ...creature.needs, satiety: 15, hygiene: 80, happiness: 80 },
    }
    const hungryDirty = {
      ...creature,
      needs: { ...creature.needs, satiety: 15, hygiene: 15, happiness: 80 },
    }
    const sadBoth = {
      ...creature,
      needs: { ...creature.needs, satiety: 15, hygiene: 15, happiness: 15 },
    }

    expect(renderHome(hungryClean, DAY)).toContain('data-pose="hungry"')
    expect(renderHome(hungryDirty, DAY)).toContain('data-pose="hungry-dirty"')
    expect(renderHome(sadBoth, DAY)).toContain('data-pose="sad-dirty"')
  })

  it('sin energía y con todas las necesidades bien sigue permitiendo cuidar', () => {
    const creature = newborn(DAY)
    const exhausted = {
      ...creature,
      energy: { ...creature.energy, current: 0 },
      needs: { ...creature.needs, satiety: 80, hygiene: 60, happiness: 80 },
    }
    const markup = renderHome(exhausted, DAY)

    expect(markup).toContain('data-pose="sleeping"')
    expect(markup).not.toContain('disabled="" aria-label="Limpiar')
    expect(markup).not.toContain('disabled="" aria-label="Mimar')
    expect(markup).toContain('Limpiar')
    expect(markup).toContain('Mimar')
  })

  it('agotada de día, se despierta sola al recuperar energía', () => {
    const creature = {
      ...newborn(DAY),
      energy: { current: 0, updatedAt: DAY },
    }

    expect(renderHome(creature, at(13))).toContain('data-pose="sleeping"')
    expect(renderHome(creature, at(14))).toContain('data-pose="normal"')
  })

  it('escala el cuadro de la criatura según su fase (#25: 43 %, 50 %, 80 % y 80 %)', () => {
    const baby = newborn(DAY)
    const juvenile: Creature = {
      ...baby,
      speciesId: 'bulbasaur',
      stage: 2,
      nickname: 'Ivysaur',
    }
    const adult: Creature = {
      ...baby,
      speciesId: 'bulbasaur',
      stage: 3,
      nickname: 'Venusaur',
    }
    const mega: Creature = { ...adult, stage: 4, nickname: 'Mega-Venusaur' }

    expect(renderHome(baby, DAY)).toContain('w-[43cqw] aspect-square')
    expect(renderHome(juvenile, DAY)).toContain('w-[50cqw] aspect-square')
    expect(renderHome(adult, DAY)).toContain('w-[80cqw] aspect-square')
    expect(renderHome(mega, DAY)).toContain('w-[80cqw] aspect-square')
  })
})
