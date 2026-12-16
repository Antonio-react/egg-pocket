import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { useTypewriter } from './useTypewriter.ts'

/** Componente mínimo para ver lo que devuelve el hook la primera vez que se pinta. */
function Probe({ text }: { text: string }) {
  const { visibleText, isDone } = useTypewriter(text)

  return <p data-done={isDone}>{visibleText}</p>
}

describe('useTypewriter', () => {
  it('empieza sin ninguna letra y sin haber terminado', () => {
    expect(renderToStaticMarkup(<Probe text="¡Hola!" />)).toBe(
      '<p data-done="false"></p>',
    )
  })

  it('da por terminado un texto vacío, porque no hay nada que escribir', () => {
    expect(renderToStaticMarkup(<Probe text="" />)).toBe(
      '<p data-done="true"></p>',
    )
  })
})
