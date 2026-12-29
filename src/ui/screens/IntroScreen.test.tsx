import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BUTTON_PRESS_CLASS } from '../components/metadata.ts'
import { INTRO_SKY_COLOR } from '../intro/drawIntro.ts'
import { IntroScreen } from './IntroScreen.tsx'

function open(reducedMotion: boolean): string {
  vi.stubGlobal('window', { matchMedia: () => ({ matches: reducedMotion }) })
  return renderToStaticMarkup(<IntroScreen onComplete={() => {}} />)
}

afterEach(() => vi.unstubAllGlobals())

describe('IntroScreen', () => {
  it('empieza con el cielo, sin el nombre todavía, y ya se puede saltar', () => {
    const html = open(false)

    expect(html).toContain(`bg-[${INTRO_SKY_COLOR}]`)
    expect(html).toContain('<canvas')
    expect(html).toContain('aria-label="Saltar la intro"')
    expect(html).not.toContain('Toca para empezar')
  })

  it('la música empieza apagada', () => {
    const html = open(false)

    expect(html).toMatch(/aria-label="Música"[^>]*aria-pressed="false"/)
    expect(html).toContain(BUTTON_PRESS_CLASS)
    // 48 × 48 px: se toca bien con el dedo.
    expect(html).toContain('h-12 w-12')
  })

  it('con «reducir movimiento» no hay música: no hay nada que acompañar', () => {
    expect(open(true)).not.toContain('Música')
  })
})
