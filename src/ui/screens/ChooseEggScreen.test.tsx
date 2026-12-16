import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ChooseEggScreen } from './ChooseEggScreen.tsx'

function renderScreen(): string {
  return renderToStaticMarkup(
    <ChooseEggScreen playerName="Antonio" onChoose={() => {}} />,
  )
}

describe('ChooseEggScreen', () => {
  it('muestra a Oak invitando a elegir, por el nombre del jugador', () => {
    const markup = renderScreen()

    expect(markup).toContain('alt="Profesor Oak"')
    expect(markup).toContain('¡Encantado, Antonio! Aquí tienes tres huevos.')
  })

  it('muestra los tres huevos, ninguno elegido', () => {
    const markup = renderScreen()

    expect(markup.split('aria-pressed="false"')).toHaveLength(4)
    expect(markup).not.toContain('aria-pressed="true"')
  })

  it('empieza con el botón desactivado, porque falta tocar un huevo', () => {
    const markup = renderScreen()

    expect(markup).toMatch(/<button[^>]*\sdisabled=""/)
    expect(markup).toContain('Toca un huevo')
    expect(markup).not.toContain('¡Te elijo a ti!')
  })
})
