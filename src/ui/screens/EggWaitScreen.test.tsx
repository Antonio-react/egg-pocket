import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { EggWaitScreen } from './EggWaitScreen.tsx'

describe('EggWaitScreen', () => {
  it('enseña el huevo elegido junto a la fogata apagada', () => {
    const html = renderToStaticMarkup(<EggWaitScreen species="squirtle" />)

    expect(html).toContain('alt="Huevo de Squirtle"')
    expect(html).toContain('alt="Fogata apagada"')
    expect(html).toContain('¡Tu aventura está a punto de comenzar!')
  })
})
