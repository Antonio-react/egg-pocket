import { afterEach, describe, expect, it, vi } from 'vitest'
import { applyThemeColor } from './useThemeColor.ts'

/** Pone los colores en una página falsa y dice cuál ve cada móvil. */
function colorsAfter(color: string) {
  const colors = { android: '', iphone: '' }
  vi.stubGlobal('document', {
    querySelector: (selector: string) =>
      selector === 'meta[name="theme-color"]'
        ? {
            setAttribute: (_: string, value: string) =>
              (colors.android = value),
          }
        : null,
    documentElement: {
      style: {
        setProperty: (name: string, value: string) => {
          if (name === '--iphone-clock-color') colors.iphone = value
        },
      },
    },
  })
  applyThemeColor(color)
  return colors
}

describe('color de la franja de la hora', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('es el mismo en Android y en el iPhone', () => {
    expect(colorsAfter('#70baeb')).toEqual({
      android: '#70baeb',
      iphone: '#70baeb',
    })
  })

  it('al cambiar de pantalla, cambia en los dos', () => {
    colorsAfter('#d3e6e1')

    expect(colorsAfter('#141d3a')).toEqual({
      android: '#141d3a',
      iphone: '#141d3a',
    })
  })
})
