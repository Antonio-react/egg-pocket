import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SaveRepository } from '../storage/SaveRepository.ts'
import { getTestGameUrl } from './testGame.ts'
import { TestPage } from './TestPage.tsx'

const repository: SaveRepository = {
  load: () => Promise.reject(new Error('no se usa al pintar')),
  save: () => Promise.reject(new Error('no se usa al pintar')),
  subscribe: () => () => {},
}

describe('TestPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('avisa de que de 23:00 a 7:00 las barras bajan a la mitad al adelantar', () => {
    // La página elige el tamaño del móvil según el ancho de la ventana
    vi.stubGlobal('window', { innerWidth: 1024 })
    const html = renderToStaticMarkup(<TestPage repository={repository} />)

    expect(html).toContain('De 23:00 a 7:00 las barras bajan a la mitad.')
    expect(html).toContain('cuenta desde las 3:00')
  })

  it('muestra los botones en orden y todos con las mismas medidas', () => {
    vi.stubGlobal('window', { innerWidth: 1024 })
    const html = renderToStaticMarkup(<TestPage repository={repository} />)
    const buttons = html.match(/<button.*?<\/button>/g) ?? []

    expect(
      buttons.map((button) =>
        button
          .replace(/<[^>]*>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim(),
      ),
    ).toEqual([
      'Empezar de cero',
      'Cerrar y abrir',
      '1 minuto',
      // El corto solo se ve por debajo de 375 px; el largo, en el resto.
      '10 min minutos',
      '1 hora',
      '4 horas',
      '12 horas',
      'Quitar espera Mimar',
      'Día Tarde Noche',
      'Cambiar fase (bebé / juvenil)',
      'Simular actualización',
    ])
    for (const button of buttons) {
      expect(button).toContain('min-h-12 w-full')
    }
  })

  it('empieza con la hora real y marca el momento del día en el que está', () => {
    vi.stubGlobal('window', { innerWidth: 1024 })
    vi.useFakeTimers({ now: new Date(2026, 0, 15, 18) })
    const html = renderToStaticMarkup(<TestPage repository={repository} />)

    expect(html).toMatch(/data-selected="false"[^>]*>Día</)
    expect(html).toMatch(/data-selected="true"[^>]*>Tarde</)
    expect(html).toMatch(/data-selected="false"[^>]*>Noche</)
    expect(html).toContain(`src="${getTestGameUrl(null)}"`)
  })

  it('explica que la partida del juego no se toca', () => {
    vi.stubGlobal('window', { innerWidth: 1024 })
    const html = renderToStaticMarkup(<TestPage repository={repository} />)

    expect(html.replace(/\s+/g, ' ')).toContain(
      'cambian solo la partida de pruebas: la de tu juego no se toca.',
    )
  })
})
