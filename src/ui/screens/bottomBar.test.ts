import { describe, expect, it } from 'vitest'
import { BOTTOM_BAR_CLASS, OAK_PANEL_CLASS } from './metadata.ts'

const sources = import.meta.glob<string>('./*Screen.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
})

describe('margen de abajo en las pantallas', () => {
  it('deja sitio para la raya del iPhone, y si no la hay son los 16 px de siempre', () => {
    expect(BOTTOM_BAR_CLASS).toBe(
      'p-4 pb-[max(1rem,calc(env(safe-area-inset-bottom)+2px))]',
    )
  })

  it('el panel de Oak lleva el mismo margen', () => {
    expect(OAK_PANEL_CLASS).toContain(BOTTOM_BAR_CLASS)
  })

  // Con `p-4` a secas, los botones quedarían debajo de la raya (#107).
  it.each(Object.entries(sources))('%s usa el margen común', (_, source) => {
    expect(source).toMatch(/BOTTOM_BAR_CLASS|OAK_PANEL_CLASS/)
    expect(source).not.toMatch(/['" ]p-4['" ]/)
  })
})
