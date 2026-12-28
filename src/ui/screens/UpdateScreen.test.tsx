import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import manifestText from '../../../public/manifest.webmanifest?raw'
import css from '../../index.css?raw'
import { BOTTOM_BAR_CLASS } from './metadata.ts'
import {
  UPDATE_BACKGROUND_COLOR,
  UPDATE_READY_MS,
  UPDATE_REDUCED_MOTION_MS,
  UPDATE_STEP_MS,
  UPDATE_TOTAL_BLOCKS,
  UpdateScreen,
} from './UpdateScreen.tsx'

const manifest = JSON.parse(manifestText) as { background_color: string }

describe('UpdateScreen', () => {
  it('usa el mismo azul marino que el fondo de carga del manifest', () => {
    expect(UPDATE_BACKGROUND_COLOR).toBe('#1d1b47')
    expect(UPDATE_BACKGROUND_COLOR).toBe(manifest.background_color)
  })

  it('muestra la Poké Ball girando, el texto inicial y la barra de 10 bloques', () => {
    const html = renderToStaticMarkup(<UpdateScreen onComplete={() => {}} />)

    expect(html).toContain('bg-[#1d1b47]')
    expect(html).toContain('animate-pokeball-spin')
    expect(html).toContain('Actualizando EggPocket…')
    expect(html).toContain('role="progressbar"')
    expect(html).toContain(`aria-valuemax="${UPDATE_TOTAL_BLOCKS}"`)
    expect(html).toContain('aria-valuenow="0"')
    expect(html).toContain(BOTTOM_BAR_CLASS)
  })

  it('no se puede saltar tocando la pantalla ni muestra avisos abajo', () => {
    const html = renderToStaticMarkup(<UpdateScreen onComplete={() => {}} />)

    expect(html).not.toContain('<button')
    expect(html).not.toContain('Saltar pantalla de actualización')
    expect(html).not.toContain('Toca para saltar')
    expect(html).not.toContain('Toca para seguir')
  })

  it('dura entre 2 y 3 segundos en total', () => {
    const totalMs = UPDATE_TOTAL_BLOCKS * UPDATE_STEP_MS + UPDATE_READY_MS

    expect(totalMs).toBeGreaterThanOrEqual(2000)
    expect(totalMs).toBeLessThanOrEqual(3000)
    expect(UPDATE_REDUCED_MOTION_MS).toBeGreaterThanOrEqual(1000)
    expect(UPDATE_REDUCED_MOTION_MS).toBeLessThanOrEqual(3000)
  })

  it('con «reducir movimiento» deja la Poké Ball quieta y oculta la barra animada', () => {
    vi.stubGlobal('window', {
      matchMedia: () => ({ matches: true }),
    })
    try {
      const html = renderToStaticMarkup(<UpdateScreen onComplete={() => {}} />)

      expect(html).toContain('Actualizando EggPocket…')
      expect(html).not.toContain('animate-pokeball-spin')
      expect(html).not.toContain('role="progressbar"')
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('la animación CSS de la Poké Ball gira a saltos y respeta reducir movimiento', () => {
    expect(css).toMatch(/@keyframes pokeball-spin/)
    expect(css).toMatch(/\.animate-pokeball-spin\s*\{[^}]*steps\(8,\s*end\)/)
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*\.animate-pokeball-spin[\s\S]*animation: none !important;/,
    )
  })
})
