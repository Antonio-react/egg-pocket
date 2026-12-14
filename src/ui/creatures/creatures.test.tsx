import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Mood, SpeciesId } from '../../game/types.ts'
import { Campfire, Creature, Egg } from './index.ts'

const SPECIES: readonly SpeciesId[] = ['bulbasaur', 'charmander', 'squirtle']
const MOODS: readonly Mood[] = ['happy', 'normal', 'sad', 'dirty', 'sleeping']

describe('Creature (SVG estilo anime)', () => {
  it('renderiza las 3 especies × 5 ánimos con viewBox 128×128, sin crispEdges y etiquetas en español', () => {
    for (const species of SPECIES) {
      const renderedMoods = new Set<string>()
      for (const mood of MOODS) {
        const html = renderToStaticMarkup(
          <Creature species={species} stage={1} mood={mood} />,
        )
        expect(html).toContain('viewBox="0 0 128 128"')
        expect(html).toContain('role="img"')
        expect(html).toContain('aria-label="')
        expect(html).not.toContain('crispEdges')
        renderedMoods.add(html)
      }
      expect(renderedMoods.size).toBe(MOODS.length)
    }
  })

  it('usa la fase 1 como respaldo visual cuando se solicitan fases 2 o 3 conservando la etiqueta de fase', () => {
    const htmlStage2 = renderToStaticMarkup(
      <Creature species="bulbasaur" stage={2} mood="happy" />,
    )
    const htmlStage3 = renderToStaticMarkup(
      <Creature species="charmander" stage={3} mood="normal" />,
    )

    expect(htmlStage2).toContain('aria-label="Ivysaur contento"')
    expect(htmlStage3).toContain('aria-label="Charizard tranquilo"')
  })

  it('omite las clases de animación cuando animated es false', () => {
    const html = renderToStaticMarkup(
      <Creature species="squirtle" stage={1} mood="happy" animated={false} />,
    )
    expect(html).not.toContain('animate-')
  })

  it('genera identificadores de degradado únicos al renderizar múltiples instancias seguidas', () => {
    const html = renderToStaticMarkup(
      <>
        <Creature species="bulbasaur" stage={1} mood="normal" />
        <Creature species="bulbasaur" stage={1} mood="normal" />
      </>,
    )

    const gradientIds = Array.from(
      html.matchAll(/<linearGradient id="([^"]+)"/g),
      (match) => match[1],
    )
    expect(gradientIds.length).toBeGreaterThan(2)
    expect(new Set(gradientIds).size).toBe(gradientIds.length)
  })
})

describe('Egg y Campfire (SVG estilo anime)', () => {
  it('renderiza 3 huevos distintos con etiquetas en español según el estado', () => {
    const eggMarkups = new Set<string>()
    for (const species of SPECIES) {
      const idle = renderToStaticMarkup(
        <Egg species={species} showCampfire={false} />,
      )
      expect(idle).toContain('viewBox="0 0 128 128"')
      expect(idle).not.toContain('crispEdges')
      eggMarkups.add(idle)
    }
    expect(eggMarkups.size).toBe(SPECIES.length)

    const warming = renderToStaticMarkup(
      <Egg species="charmander" warming showCampfire={false} />,
    )
    const ready = renderToStaticMarkup(
      <Egg species="squirtle" readyToHatch showCampfire={false} />,
    )
    expect(warming).toContain('aria-label="Huevo de Charmander calentándose"')
    expect(ready).toContain(
      'aria-label="Huevo de Squirtle listo para eclosionar"',
    )
  })

  it('incluye la fogata encendida o apagada cuando showCampfire es true', () => {
    const withLitFire = renderToStaticMarkup(
      <Egg species="bulbasaur" warming showCampfire />,
    )
    const withUnlitFire = renderToStaticMarkup(
      <Egg species="bulbasaur" warming={false} showCampfire />,
    )

    expect(withLitFire).toContain('aria-label="Fogata encendida"')
    expect(withUnlitFire).toContain('aria-label="Fogata apagada"')
  })

  it('renderiza Campfire distinta para encendida y apagada y respeta animated={false}', () => {
    const lit = renderToStaticMarkup(<Campfire lit />)
    const unlit = renderToStaticMarkup(<Campfire lit={false} />)
    const staticLit = renderToStaticMarkup(<Campfire lit animated={false} />)

    expect(lit).toContain('viewBox="0 0 128 80"')
    expect(lit).toContain('aria-label="Fogata encendida"')
    expect(unlit).toContain('aria-label="Fogata apagada"')
    expect(lit).not.toBe(unlit)
    expect(staticLit).not.toContain('animate-')
  })
})
