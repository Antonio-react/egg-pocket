import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { getHatchIntroMessages } from '../../game/hatchIntro.ts'
import { HatchIntroScreen } from './HatchIntroScreen.tsx'

function renderIntro(): string {
  return renderToStaticMarkup(
    <HatchIntroScreen
      playerName="Antonio"
      species="squirtle"
      onComplete={() => {}}
    />,
  )
}

describe('HatchIntroScreen', () => {
  it('vuelve Oak con la criatura recién nacida a su lado', () => {
    const markup = renderIntro()

    expect(markup).toContain('alt="Profesor Oak"')
    expect(markup).toContain('squirtle-normal')
  })

  it('empieza felicitando por el nombre y se pasa tocando', () => {
    const markup = renderIntro()

    expect(markup).toContain(
      '¡Enhorabuena, Antonio! ¡Tu Squirtle ya ha salido del cascarón!',
    )
    expect(markup).toContain('<button')
    expect(markup).toContain('Toca para seguir')
  })

  it('guarda desde el principio el hueco de la frase más larga, para que Oak no salte', () => {
    const markup = renderIntro()

    for (const message of getHatchIntroMessages('Antonio', 'squirtle')) {
      expect(markup).toContain(message)
    }
  })
})
