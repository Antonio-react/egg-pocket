import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { HATCH_ANIMATION_MS, HatchAnimation } from './HatchAnimation.tsx'

function renderHatch(): string {
  return renderToStaticMarkup(
    <HatchAnimation species="bulbasaur" onComplete={() => {}} />,
  )
}

describe('HatchAnimation', () => {
  it('dura unos 6 segundos, como se decidió en la #68', () => {
    expect(HATCH_ANIMATION_MS).toBe(6300)
  })

  it('deja en el suelo los restos de cáscara, que aparecen con el destello', () => {
    const markup = renderHatch()

    expect(markup).toContain('data-accent="eggshell"')
    expect(markup).toContain('animate-hatch-eggshell')
  })

  it('tiene el huevo que tiembla y se raja, y el halo', () => {
    const markup = renderHatch()

    expect(markup).toContain('animate-hatch-egg')
    expect(markup).toContain('animate-hatch-crack-line')
    expect(markup).toContain('animate-hatch-halo')
  })

  // Va dentro del paisaje, que recorta lo que se sale: Safari cortaba ahí el destello.
  it('no lleva el destello: lo pone la pantalla, para que cubra también el suelo', () => {
    expect(renderHatch()).not.toContain('animate-hatch-flash')
  })

  it('saca a la criatura de pie y con su dibujo normal, la de recién nacida', () => {
    const markup = renderHatch()

    expect(markup).toContain('animate-hatch-creature')
    expect(markup).toContain('data-pose="normal"')
    expect(markup).toContain('bulbasaur-normal')
  })

  it('lleva chispas doradas al rajarse y con el destello, y destellos azules mientras está blanca', () => {
    const markup = renderHatch()

    expect(markup).toContain('data-spark="gold"')
    expect(markup).toContain('data-spark="blue"')
  })

  it('sonríe antes del saltito: cambia del dibujo normal al contento', () => {
    const markup = renderHatch()

    expect(markup).toContain('bulbasaur-happy')
    expect(markup).toContain('animate-hatch-smile-in')
  })

  it('la fogata está apagada y se desvanece mientras brilla el huevo', () => {
    const markup = renderHatch()

    expect(markup).toContain('alt="Fogata apagada"')
    expect(markup).toContain('animate-hatch-campfire-out')
    expect(markup).not.toContain('Fogata encendida')
  })
})
