import { describe, expect, it } from 'vitest'
import html from '../index.html?raw'
import css from './index.css?raw'

describe('letra del juego', () => {
  const fonts = [...css.matchAll(/url\('\.\/(assets\/fonts\/[^']+)'\)/g)].map(
    (match) => match[1],
  )

  it('se pide nada más abrir la página, sin esperar a los estilos', () => {
    expect(fonts).toHaveLength(2)
    for (const font of fonts) {
      const link = html.match(new RegExp(`<link[^>]*/src/${font}[^>]*>`))?.[0]
      expect(link).toContain('rel="preload"')
      expect(link).toContain('as="font"')
      // Sin `crossorigin`, el navegador la descargaría dos veces.
      expect(link).toContain('crossorigin')
    }
  })

  it('mientras carga no se enseña otra letra', () => {
    expect(css.match(/font-display: block;/g)).toHaveLength(2)
    expect(css).not.toContain('font-display: swap')
  })
})
