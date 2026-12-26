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

  it('al fondo, ajusta a Oak al sitio que dejan los huevos', () => {
    const markup = renderToStaticMarkup(<OakScene oakPosition="back" />)

    expect(markup).toMatch(/<img[^>]*h-\(--oak-back\)/)
  })

  it('con los huevos, encoge lo que ocupa la hora del iPhone para que no le tape la cabeza', () => {
    expect(renderToStaticMarkup(<OakScene oakPosition="back" />)).toContain(
      '[--oak-back:calc(64cqh-62px-env(safe-area-inset-top)*0.96)]',
    )
  })

  // Con el teclado abierto, la cabeza quedaba detrás de la cámara del iPhone. Sin la
  // franja de la hora (Android, navegador) `--clock` es 0 y Oak se queda como estaba.
  it('en el centro, baja y encoge lo que ocupa la hora del iPhone', () => {
    const markup = renderToStaticMarkup(<OakScene />)

    expect(markup).toContain('[--clock:calc(env(safe-area-inset-top)*1.3)]')
    expect(markup).toContain('(100cqh-var(--clock))*1.15')
    expect(markup).toContain(
      'w-[min(100cqw,76.7cqh,(100cqh-var(--clock))*0.882)]',
    )
    expect(markup).toContain('100cqh-var(--clock)-0.85*var(--stage)')
    expect(
      renderToStaticMarkup(<OakScene oakPosition="right" />),
    ).not.toContain('--clock')
  })
})
