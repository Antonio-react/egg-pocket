import { describe, expect, it } from 'vitest'
import {
  BOTTOM_BAR_CLASS,
  NAME_PANEL_KEYBOARD_CLASS,
  NAME_PANEL_SLOT_CLASS,
  OAK_PANEL_CLASS,
  WELCOME_PANEL_HEIGHT_CLASS,
} from './metadata.ts'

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
  it('el alto reservado en la bienvenida cuenta el margen de abajo del iPhone', () => {
    expect(WELCOME_PANEL_HEIGHT_CLASS).toContain(
      'min-h-[calc(11.5rem+max(1rem,env(safe-area-inset-bottom)+2px))]',
    )
  })

  it('al pedir el nombre se guarda el mismo alto, para que Oak no se mueva', () => {
    const heights = [
      ...WELCOME_PANEL_HEIGHT_CLASS.matchAll(/min-h-(\[\S+\])/g),
    ].map(([, height]) => `:h-${height}`)

    expect(heights).toHaveLength(2)
    for (const height of heights) {
      expect(NAME_PANEL_SLOT_CLASS).toContain(height)
    }
  })

  it('solo con el teclado abierto se quita el margen de la raya', () => {
    expect(NAME_PANEL_KEYBOARD_CLASS).toBe(
      '[@container(min-aspect-ratio:5/7)]:pb-4!',
    )
    expect(sources['./WelcomeScreen.tsx']).toContain(
      '${BOTTOM_BAR_CLASS} ${NAME_PANEL_KEYBOARD_CLASS}',
    )
  })

  // Con `p-4` a secas, los botones quedarían debajo de la raya (#107).
  it.each(
    Object.entries(sources).filter(([file]) => file !== './IntroScreen.tsx'),
  )('%s usa el margen común', (_, source) => {
    expect(source).toMatch(/BOTTOM_BAR_CLASS|OAK_PANEL_CLASS/)
    expect(source).not.toMatch(/['" ]p-4['" ]/)
  })

  // Abajo no tiene botones ni cuadros: solo un texto, que ya queda más alto.
  it('en la intro, «Toca para empezar» queda por encima del margen', () => {
    const percent = sources['./IntroScreen.tsx'].match(/bottom-\[(\d+)%\]/)?.[1]
    const smallestIphoneWithBar = 812

    expect((Number(percent) / 100) * smallestIphoneWithBar).toBeGreaterThan(50)
  })
})
