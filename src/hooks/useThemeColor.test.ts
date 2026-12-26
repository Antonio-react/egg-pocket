import { afterEach, describe, expect, it, vi } from 'vitest'
import { applyThemeColor } from './useThemeColor.ts'

/** Pone los colores en una página falsa y dice cuál ve cada móvil. */
function colorsAfter(...args: Parameters<typeof applyThemeColor>) {
  const colors = { android: '', iphone: '' }
  vi.stubGlobal('document', {
    querySelector: (selector: string) =>
      selector === 'meta[name="theme-color"]'
        ? {
            setAttribute: (_: string, color: string) =>
              (colors.android = color),
          }
        : null,
    documentElement: {
      style: {
        setProperty: (name: string, color: string) => {
          if (name === '--iphone-clock-color') colors.iphone = color
        },
      },
    },
  })
  applyThemeColor(...args)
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

  it('el iPhone puede llevar otro sin cambiar el de Android', () => {
    expect(colorsAfter('#d3e6e1', '#486666')).toEqual({
      android: '#d3e6e1',
      iphone: '#486666',
    })
  })
})
