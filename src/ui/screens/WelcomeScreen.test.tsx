import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { WelcomeScreen } from './WelcomeScreen.tsx'

describe('WelcomeScreen', () => {
  it('empieza con Oak presentándose', () => {
    const markup = renderToStaticMarkup(<WelcomeScreen onComplete={() => {}} />)

    expect(markup).toContain('alt="Profesor Oak"')
    expect(markup).toContain(
      '¡Hola! ¡Este es el mundo de Pokémon! Soy Oak, el Profesor Pokémon.',
    )
  })

  it('invita a tocar la caja para seguir', () => {
    const markup = renderToStaticMarkup(<WelcomeScreen onComplete={() => {}} />)

    expect(markup).toContain('<button')
    expect(markup).toContain('Toca para seguir')
  })

  it('no pide el nombre hasta la última frase', () => {
    const markup = renderToStaticMarkup(<WelcomeScreen onComplete={() => {}} />)

    expect(markup).not.toContain('<input')
  })

  it('guarda el hueco de la frase más larga, para que nada se mueva al pasar', () => {
    const markup = renderToStaticMarkup(<WelcomeScreen onComplete={() => {}} />)

    expect(markup).toContain('He encontrado unos huevos muy especiales.')
  })
})
