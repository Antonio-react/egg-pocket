import { describe, expect, it } from 'vitest'
import { BOTTOM_BAR_CLASS, OAK_PANEL_CLASS } from './metadata.ts'

const sources = import.meta.glob<string>('./*Screen.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
})

describe('margen de abajo en las pantallas', () => {
  it('en el iPhone deja libres la raya y las esquinas redondeadas; si no, los 16 px de siempre', () => {
    expect(BOTTOM_BAR_CLASS).toBe(
      'p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]',
    )
  })

  // «Toca para seguir» ya queda alto: solo hace falta librar la raya.
  it('el panel donde Oak habla se queda como estaba', () => {
    expect(OAK_PANEL_CLASS).toContain(
      'p-4 pb-[max(1rem,calc(env(safe-area-inset-bottom)+2px))]',
    )
  })

  // Sin sumarlo, en el iPhone no cabían 3 líneas y Oak subía al cambiar de frase.
  it('el alto reservado para Oak cuenta el margen de abajo del iPhone', () => {
    expect(OAK_PANEL_CLASS).toContain(
      ' min-h-[calc(11.5rem+max(1rem,env(safe-area-inset-bottom)+2px))]',
    )
  })

  // Con `p-4` a secas, los botones quedarían debajo de la raya (#107).
  it.each(Object.entries(sources))('%s usa el margen común', (_, source) => {
    expect(source).toMatch(/BOTTOM_BAR_CLASS|OAK_PANEL_CLASS/)
    expect(source).not.toMatch(/['" ]p-4['" ]/)
  })
})
