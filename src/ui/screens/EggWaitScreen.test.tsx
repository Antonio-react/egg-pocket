import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { KNOWN_NEW_MOON_MS, SYNODIC_MONTH_MS } from '../../game/moon.ts'
import { EggWaitScreen } from './EggWaitScreen.tsx'

describe('EggWaitScreen', () => {
  it('enseña el huevo elegido junto a la fogata apagada en el paisaje nocturno de su especie', () => {
    const html = renderToStaticMarkup(
      <EggWaitScreen
        species="squirtle"
        now={KNOWN_NEW_MOON_MS + SYNODIC_MONTH_MS / 2}
      />,
    )

    expect(html).toContain('data-species="squirtle"')
    expect(html).toContain('data-time-of-day="night"')
    expect(html).toContain('data-moon-phase="full"')
    expect(html).toContain('alt="Huevo de Squirtle"')
    expect(html).toContain('alt="Fogata apagada"')
    expect(html).toContain('¡Tu aventura está a punto de comenzar!')
  })
})
