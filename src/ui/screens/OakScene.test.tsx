import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { OakScene } from './OakScene.tsx'

describe('OakScene', () => {
  it('muestra al profesor Oak con un texto alternativo', () => {
    const markup = renderToStaticMarkup(<OakScene />)

    expect(markup).toContain('alt="Profesor Oak"')
    expect(markup).toMatch(/src="[^"]*oak\.webp"/)
  })

  it('oculta la plataforma a los lectores de pantalla, porque es decoración', () => {
    const markup = renderToStaticMarkup(<OakScene />)

    expect(markup).toContain('aria-hidden="true"')
  })

  it('muestra dentro de la escena lo que se le pase', () => {
    const markup = renderToStaticMarkup(
      <OakScene>
        <p>Charmander</p>
      </OakScene>,
    )

    expect(markup).toContain('<p>Charmander</p>')
  })

  it('coloca a Oak en el centro si no se indica otra cosa', () => {
    const markup = renderToStaticMarkup(<OakScene />)

    expect(markup).toMatch(/<img[^>]*left-1\/2/)
  })

  it('aparta a Oak a la derecha para dejar sitio a la criatura bajo su mano', () => {
    const markup = renderToStaticMarkup(<OakScene oakPosition="right" />)

    expect(markup).toMatch(/<img[^>]*left-\[65%\]/)
    expect(markup).not.toMatch(/<img[^>]*left-1\/2/)
  })

  it('pone a Oak más pequeño y al fondo para dejar sitio a los huevos', () => {
    const markup = renderToStaticMarkup(<OakScene oakPosition="back" />)

    expect(markup).toMatch(/<img[^>]*h-\[48%\]/)
  })
})
