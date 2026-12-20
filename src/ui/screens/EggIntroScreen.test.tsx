import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { getEggIntroMessages } from '../../game/eggIntro.ts'
import { EggIntroScreen } from './EggIntroScreen.tsx'

function renderIntro(): string {
  return renderToStaticMarkup(
    <EggIntroScreen
      playerName="Antonio"
      species="charmander"
      onComplete={() => {}}
    />,
  )
}

describe('EggIntroScreen', () => {
  it('muestra a Oak con el huevo elegido, sin señales de que vaya a abrirse', () => {
    const markup = renderIntro()

    expect(markup).toContain('alt="Profesor Oak"')
    expect(markup).toContain('alt="Huevo de Charmander"')
  })

  it('empieza felicitando al jugador por su elección', () => {
    expect(renderIntro()).toContain(
      '¡Buena elección, Antonio! Este huevo de Charmander ya es tuyo.',
    )
  })

  it('invita a tocar la caja para seguir', () => {
    const markup = renderIntro()

    expect(markup).toContain('<button')
    expect(markup).toContain('Toca para seguir')
  })

  it('guarda desde el principio el hueco de la frase más larga, para que Oak no salte', () => {
    const markup = renderIntro()

    for (const message of getEggIntroMessages('Antonio', 'charmander')) {
      expect(markup).toContain(message)
    }
  })
})
