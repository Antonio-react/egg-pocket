import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { SpeciesId } from '../../game/types.ts'
import { EggPicker } from './EggPicker.tsx'

function renderPicker(selected: SpeciesId | null): string {
  return renderToStaticMarkup(
    <EggPicker selected={selected} onSelect={() => {}} />,
  )
}

function count(markup: string, text: string): number {
  return markup.split(text).length - 1
}

describe('EggPicker', () => {
  it('muestra un botón por cada uno de los tres huevos', () => {
    const markup = renderPicker(null)

    expect(count(markup, '<button')).toBe(3)
    expect(markup).toContain('aria-label="Huevo de Bulbasaur"')
    expect(markup).toContain('aria-label="Huevo de Charmander"')
    expect(markup).toContain('aria-label="Huevo de Squirtle"')
  })

  it('empieza sin ninguno elegido y sin oscurecer ninguno', () => {
    const markup = renderPicker(null)

    expect(count(markup, 'aria-pressed="true"')).toBe(0)
    expect(count(markup, 'brightness-75')).toBe(0)
  })

  it('marca solo el huevo elegido y oscurece los otros dos', () => {
    const markup = renderPicker('charmander')

    expect(markup).toMatch(
      /<button[^>]*aria-label="Huevo de Charmander"[^>]*aria-pressed="true"/,
    )
    expect(count(markup, 'aria-pressed="true"')).toBe(1)
    expect(count(markup, 'brightness-75')).toBe(2)
  })
})
