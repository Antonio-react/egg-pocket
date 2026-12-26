import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { focusWithoutScroll } from './focusWithoutScroll.ts'
import { PlayerNameForm } from './PlayerNameForm.tsx'

function renderForm(value: string): string {
  return renderToStaticMarkup(
    <PlayerNameForm value={value} onChange={() => {}} onSubmit={() => {}} />,
  )
}

const DISABLED_BUTTON = /<button[^>]*\sdisabled=""/

describe('PlayerNameForm', () => {
  it('muestra el nombre escrito en un campo con etiqueta accesible', () => {
    const markup = renderForm('Antonio')

    expect(markup).toContain('aria-label="Tu nombre"')
    expect(markup).toContain('value="Antonio"')
  })

  it('explica el largo que debe tener el nombre', () => {
    expect(renderForm('')).toContain('De 3 a 12 letras')
  })

  it('desactiva «Aceptar» mientras el nombre no es válido', () => {
    expect(renderForm('')).toMatch(DISABLED_BUTTON)
    expect(renderForm('An')).toMatch(DISABLED_BUTTON)
    expect(renderForm('Antonio7')).toMatch(DISABLED_BUTTON)
  })

  it('activa «Aceptar» cuando el nombre es válido', () => {
    const markup = renderForm('Antonio')

    expect(markup).toContain('Aceptar')
    expect(markup).toContain('type="submit"')
    expect(markup).not.toMatch(DISABLED_BUTTON)
  })

  it('solo envía el nombre si es válido, aunque el teclado se salte el botón', () => {
    const onSubmit = vi.fn()
    const submit = (value: string) =>
      PlayerNameForm({ value, onChange: () => {}, onSubmit }).props.onSubmit({
        preventDefault: () => {},
      })

    submit('An')
    expect(onSubmit).not.toHaveBeenCalled()

    submit('Antonio')
    expect(onSubmit).toHaveBeenCalledOnce()
  })

  it('al tocar el campo, el iPhone no desplaza la página', () => {
    const form = PlayerNameForm({
      value: '',
      onChange: () => {},
      onSubmit: () => {},
    })
    const [row] = form.props.children
    const [input] = row.props.children

    expect(input.props.onTouchEnd).toBe(focusWithoutScroll)
  })
})
