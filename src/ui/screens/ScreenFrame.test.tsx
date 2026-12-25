import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { App } from '../../App.tsx'
import type { SaveRepository } from '../../storage/SaveRepository.ts'
import { SCREEN_BACKGROUND_CLASS } from './metadata.ts'
import { ScreenFrame } from './ScreenFrame.tsx'

/** Las clases de cada etiqueta que envuelve el contenido, de fuera adentro. */
function frameClasses(html: string): string[][] {
  return [...html.matchAll(/class="([^"]*)"/g)].map((match) =>
    match[1].split(' '),
  )
}

/**
 * En Android, con la app instalada, `100dvh` cuenta la barra del sistema después
 * de recargar: lo de abajo queda tapado (#105). El alto sale de los bordes de la
 * ventana, y `dvh` solo puede servir de tope.
 */
function expectWindowHeight(classes: string[]) {
  expect(classes).toContain('fixed')
  expect(classes).toContain('inset-0')
  expect(classes).not.toContain('h-dvh')
  expect(classes).not.toContain('min-h-dvh')
}

describe('alto de la pantalla', () => {
  it('el marco del juego se ajusta a la ventana, no a dvh', () => {
    const frames = frameClasses(
      renderToStaticMarkup(<ScreenFrame>juego</ScreenFrame>),
    )

    expect(frames).toHaveLength(3)
    frames.slice(0, 2).forEach(expectWindowHeight)
  })

  it('nunca es más alto que la zona visible', () => {
    const frames = frameClasses(
      renderToStaticMarkup(<ScreenFrame>juego</ScreenFrame>),
    )

    expect(frames[1]).toContain('max-h-dvh')
  })

  it('instalada no usa el tope: en el iPhone dejaría un hueco abajo', () => {
    const frames = frameClasses(
      renderToStaticMarkup(<ScreenFrame>juego</ScreenFrame>),
    )

    expect(frames[1]).toContain('[@media(display-mode:standalone)]:max-h-none')
  })

  it('la sombra de la hora mide 0 si no hay nada encima del juego y no estorba al tocar', () => {
    const frames = frameClasses(
      renderToStaticMarkup(<ScreenFrame>juego</ScreenFrame>),
    )

    expect(frames[2]).toContain('h-[calc(env(safe-area-inset-top)*1.25)]')
    expect(frames[2]).toContain('pointer-events-none')
  })

  it('todo el marco lleva el fondo del juego, que es el que copia el iPhone arriba', () => {
    const frames = frameClasses(
      renderToStaticMarkup(<ScreenFrame>juego</ScreenFrame>),
    )

    frames
      .slice(0, 2)
      .forEach((classes) => expect(classes).toContain(SCREEN_BACKGROUND_CLASS))
  })

  it('la pantalla de carga también se ajusta a la ventana', () => {
    vi.stubGlobal('window', {})
    const repository: SaveRepository = {
      load: () => new Promise(() => {}),
      save: () => Promise.resolve(),
    }
    const html = renderToStaticMarkup(<App repository={repository} />)
    vi.unstubAllGlobals()

    expect(html).toContain('aria-busy="true"')
    expectWindowHeight(frameClasses(html)[0])
  })
})
