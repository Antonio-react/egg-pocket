import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SaveRepository } from '../storage/SaveRepository.ts'
import { TestPage } from './TestPage.tsx'

const repository: SaveRepository = {
  load: () => Promise.reject(new Error('no se usa al pintar')),
  save: () => Promise.reject(new Error('no se usa al pintar')),
}

describe('TestPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('avisa de que de 23:00 a 7:00 las barras bajan a la mitad al adelantar', () => {
    // La página elige el tamaño del móvil según el ancho de la ventana
    vi.stubGlobal('window', { innerWidth: 1024 })
    const html = renderToStaticMarkup(<TestPage repository={repository} />)

    expect(html).toContain('De 23:00 a 7:00 las barras bajan a la mitad.')
    expect(html).toContain('cuenta desde las 3:00')
  })
})
