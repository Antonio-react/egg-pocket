import { afterEach, describe, expect, it, vi } from 'vitest'
import { focusWithoutScroll } from './focusWithoutScroll.ts'

function touchField({ iphone = true, focused = false } = {}) {
  const field = { focus: vi.fn() }
  const preventDefault = vi.fn()
  vi.stubGlobal('CSS', {
    supports: (name: string) => iphone && name === '-webkit-touch-callout',
  })
  vi.stubGlobal('document', { activeElement: focused ? field : null })

  focusWithoutScroll({
    currentTarget: field as unknown as HTMLElement,
    preventDefault,
  })

  return { focus: field.focus, preventDefault }
}

describe('focusWithoutScroll', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('en el iPhone abre el teclado sin desplazar la página', () => {
    const { focus, preventDefault } = touchField()

    expect(preventDefault).toHaveBeenCalledOnce()
    expect(focus).toHaveBeenCalledWith({ preventScroll: true })
  })

  it('con el campo ya activo no hace nada, para poder mover el cursor', () => {
    const { focus, preventDefault } = touchField({ focused: true })

    expect(preventDefault).not.toHaveBeenCalled()
    expect(focus).not.toHaveBeenCalled()
  })

  it('en Android no cambia nada', () => {
    const { focus, preventDefault } = touchField({ iphone: false })

    expect(preventDefault).not.toHaveBeenCalled()
    expect(focus).not.toHaveBeenCalled()
  })
})
