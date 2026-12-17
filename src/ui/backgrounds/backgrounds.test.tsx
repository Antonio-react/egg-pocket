import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MOON_PHASES, getMoonPhaseById } from '../../game/moon.ts'
import type { SpeciesId } from '../../game/types.ts'
import {
  HabitatBackground,
  Moon,
  getBackgroundAsset,
  getLavaOverlayAsset,
} from './index.ts'

const SPECIES: readonly SpeciesId[] = ['bulbasaur', 'charmander', 'squirtle']

describe('assets de fondos', () => {
  it('devuelve un paisaje WebP único por especie y capa de lava solo para Charmander', () => {
    const urls = new Set(SPECIES.map((species) => getBackgroundAsset(species)))
    expect(urls.size).toBe(SPECIES.length)
    for (const url of urls) {
      expect(url).toContain('.webp')
    }

    expect(getLavaOverlayAsset('bulbasaur')).toBeNull()
    expect(getLavaOverlayAsset('squirtle')).toBeNull()
    expect(getLavaOverlayAsset('charmander')).toContain('charmander-lava')
  })
})

describe('Moon', () => {
  it('renderiza las 8 fases con su etiqueta en español y data-moon-phase', () => {
    for (const meta of MOON_PHASES) {
      const phase = getMoonPhaseById(meta.id)
      const html = renderToStaticMarkup(<Moon phase={phase} />)

      expect(html).toContain(`aria-label="Luna: ${meta.label}"`)
      expect(html).toContain(`data-moon-phase="${meta.id}"`)
      expect(html).toContain('role="img"')
    }
  })

  it('omite el halo y la cara iluminada en luna nueva y los muestra en luna llena', () => {
    const newMoonHtml = renderToStaticMarkup(
      <Moon phase={getMoonPhaseById('new')} />,
    )
    const fullMoonHtml = renderToStaticMarkup(
      <Moon phase={getMoonPhaseById('full')} />,
    )

    expect(newMoonHtml).not.toContain('#f7efc9')
    expect(fullMoonHtml).toContain('#f7efc9')
    expect(fullMoonHtml).toContain('#ded29e')
    expect(fullMoonHtml).toContain('#bcae78')
  })
})

describe('HabitatBackground', () => {
  it('muestra estrellas y luna únicamente de noche', () => {
    const dayHtml = renderToStaticMarkup(
      <HabitatBackground species="bulbasaur" timeOfDay="day" />,
    )
    const afternoonHtml = renderToStaticMarkup(
      <HabitatBackground species="bulbasaur" timeOfDay="afternoon" />,
    )
    const nightHtml = renderToStaticMarkup(
      <HabitatBackground species="bulbasaur" timeOfDay="night" />,
    )

    expect(dayHtml).not.toContain('data-moon-phase')
    expect(dayHtml).not.toContain('animate-star-twinkle')

    expect(afternoonHtml).not.toContain('data-moon-phase')
    expect(afternoonHtml).toContain('sepia-')

    expect(nightHtml).toContain('data-moon-phase')
    expect(nightHtml).toContain('animate-star-twinkle')
  })

  it('superpone la capa de lava solo en Charmander y la hace brillar de noche', () => {
    const bulbaNight = renderToStaticMarkup(
      <HabitatBackground species="bulbasaur" timeOfDay="night" />,
    )
    const charDay = renderToStaticMarkup(
      <HabitatBackground species="charmander" timeOfDay="day" />,
    )
    const charNight = renderToStaticMarkup(
      <HabitatBackground species="charmander" timeOfDay="night" />,
    )

    expect(bulbaNight).not.toContain('charmander-lava')
    expect(charDay).toContain('charmander-lava')
    expect(charDay).not.toContain('animate-lava-glow')
    expect(charNight).toContain('charmander-lava')
    expect(charNight).toContain('animate-lava-glow')
  })

  it('baja la luna cuando panelOpen está activo', () => {
    const closedHtml = renderToStaticMarkup(
      <HabitatBackground
        species="squirtle"
        timeOfDay="night"
        panelOpen={false}
      />,
    )
    const openHtml = renderToStaticMarkup(
      <HabitatBackground species="squirtle" timeOfDay="night" panelOpen />,
    )

    expect(closedHtml).toContain('data-lowered="false"')
    expect(closedHtml).toContain('top-[8%]')
    expect(openHtml).toContain('data-lowered="true"')
    expect(openHtml).toContain('top-[30%]')
  })

  it('omite las clases de animación cuando animated es false', () => {
    const html = renderToStaticMarkup(
      <HabitatBackground
        species="charmander"
        timeOfDay="night"
        animated={false}
      />,
    )

    expect(html).not.toContain('animate-lava-glow')
    expect(html).not.toContain('animate-star-twinkle')
  })
})
