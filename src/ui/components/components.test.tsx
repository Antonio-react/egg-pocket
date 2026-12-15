import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  ActionButton,
  CareActionBar,
  CareActionButton,
  clampNeedValue,
  DialogueBox,
  formatCooldown,
  getNeedStatus,
  hasCriticalNeed,
  hasHygieneWarning,
  NeedBar,
  PixelIcon,
  StatusPanel,
} from './index.ts'

describe('helpers y metadatos de componentes', () => {
  it('acota valores de necesidad entre 0 y 100 y maneja valores no finitos', () => {
    expect(clampNeedValue(-12)).toBe(0)
    expect(clampNeedValue(0)).toBe(0)
    expect(clampNeedValue(49.6)).toBe(50)
    expect(clampNeedValue(150)).toBe(100)
    expect(clampNeedValue(Number.NaN)).toBe(0)
    expect(clampNeedValue(Number.POSITIVE_INFINITY)).toBe(0)
  })

  it('clasifica el estado visual según los umbrales del diseño (<25, 25–70, >70)', () => {
    expect(getNeedStatus(0)).toBe('critical')
    expect(getNeedStatus(24)).toBe('critical')
    expect(getNeedStatus(25)).toBe('normal')
    expect(getNeedStatus(50)).toBe('normal')
    expect(getNeedStatus(70)).toBe('normal')
    expect(getNeedStatus(71)).toBe('high')
    expect(getNeedStatus(100)).toBe('high')
  })

  it('detecta el aviso suave de higiene (< 50) y las necesidades críticas (< 25)', () => {
    expect(hasHygieneWarning(0)).toBe(true)
    expect(hasHygieneWarning(49)).toBe(true)
    expect(hasHygieneWarning(50)).toBe(false)

    expect(hasCriticalNeed({ satiety: 25, hygiene: 25, happiness: 25 })).toBe(
      false,
    )
    expect(hasCriticalNeed({ satiety: 80, hygiene: 24, happiness: 90 })).toBe(
      true,
    )
    expect(hasCriticalNeed({ satiety: 24, hygiene: 90, happiness: 90 })).toBe(
      true,
    )
    expect(hasCriticalNeed({ satiety: 90, hygiene: 90, happiness: 24 })).toBe(
      true,
    )
  })

  it('formatea el tiempo restante de enfriamiento en segundos o minutos', () => {
    expect(formatCooldown(0)).toBe('')
    expect(formatCooldown(-100)).toBe('')
    expect(formatCooldown(Number.NaN)).toBe('')
    expect(formatCooldown(1)).toBe('1 s')
    expect(formatCooldown(45_000)).toBe('45 s')
    expect(formatCooldown(60_000)).toBe('1 min')
    expect(formatCooldown(61_000)).toBe('2 min')
    expect(formatCooldown(1_800_000)).toBe('30 min')
  })
})

describe('PixelIcon y NeedBar', () => {
  it('renderiza los 4 iconos pixel art como SVG decorativos', () => {
    for (const name of ['apple', 'droplet', 'heart', 'flame'] as const) {
      const html = renderToStaticMarkup(<PixelIcon name={name} />)
      expect(html).toContain('<svg')
      expect(html).toContain('aria-hidden="true"')
      expect(html).toContain('shape-rendering="crispEdges"')
    }
  })

  it('renderiza NeedBar con colores semáforo y atributos ARIA en español', () => {
    const highHtml = renderToStaticMarkup(<NeedBar need="satiety" value={80} />)
    const normalHtml = renderToStaticMarkup(
      <NeedBar need="happiness" value={55} />,
    )
    const criticalHtml = renderToStaticMarkup(
      <NeedBar need="satiety" value={20} />,
    )

    expect(highHtml).toContain('Saciedad')
    expect(highHtml).toContain('role="progressbar"')
    expect(highHtml).toContain('aria-valuenow="80"')
    expect(highHtml).toContain('bg-emerald-500')
    expect(highHtml).toContain('width:80%')

    expect(normalHtml).toContain('Felicidad')
    expect(normalHtml).toContain('bg-amber-400')
    expect(normalHtml).toContain('aria-valuetext="55 de 100"')

    expect(criticalHtml).toContain('bg-rose-500')
    expect(criticalHtml).toContain('aria-valuetext="20 de 100, nivel crítico"')
  })

  it('muestra el aviso suave de limpieza solo en higiene entre 25 y 49', () => {
    const hygieneSoft = renderToStaticMarkup(
      <NeedBar need="hygiene" value={40} />,
    )
    const satietyNormal = renderToStaticMarkup(
      <NeedBar need="satiety" value={40} />,
    )
    const hygieneCritical = renderToStaticMarkup(
      <NeedBar need="hygiene" value={20} />,
    )

    expect(hygieneSoft).toContain('Empieza a ensuciarse')
    expect(hygieneSoft).toContain(
      'aria-valuetext="40 de 100, necesita limpieza"',
    )
    expect(hygieneSoft).toContain('bg-amber-400')

    expect(satietyNormal).not.toContain('Empieza a ensuciarse')
    expect(hygieneCritical).not.toContain('Empieza a ensuciarse')
    expect(hygieneCritical).toContain('bg-rose-500')
  })

  it('acota valores fuera de rango al renderizar NeedBar', () => {
    const html = renderToStaticMarkup(<NeedBar need="satiety" value={140} />)
    expect(html).toContain('aria-valuenow="100"')
    expect(html).toContain('width:100%')
  })
})

describe('StatusPanel', () => {
  it('renderiza cerrado por defecto con nombre, nivel, flecha parpadeante y aviso rojo si algo baja de 25', () => {
    const healthyClosed = renderToStaticMarkup(
      <StatusPanel
        name="Charmander"
        level={1}
        needs={{ satiety: 80, hygiene: 90, happiness: 75 }}
      />,
    )
    const criticalClosed = renderToStaticMarkup(
      <StatusPanel
        name="Charmander"
        level={3}
        needs={{ satiety: 80, hygiene: 18, happiness: 75 }}
      />,
    )
    const staticClosed = renderToStaticMarkup(
      <StatusPanel
        name="Bulbasaur"
        level={1}
        needs={{ satiety: 80, hygiene: 90, happiness: 75 }}
        animated={false}
      />,
    )

    expect(healthyClosed).toContain('aria-expanded="false"')
    expect(healthyClosed).toContain('Charmander')
    expect(healthyClosed).toContain('Nv. 1')
    expect(healthyClosed).toContain('animate-ui-cursor-blink')
    expect(healthyClosed).not.toContain('bg-rose-600')
    expect(healthyClosed).not.toContain('Saciedad')

    expect(criticalClosed).toContain('Nv. 3')
    expect(criticalClosed).toContain('bg-rose-600')
    expect(criticalClosed).toContain('Aviso: alguna necesidad está baja')

    expect(staticClosed).not.toContain('animate-ui-cursor-blink')
  })

  it('renderiza las tres barras y oculta el aviso rojo cuando está abierto', () => {
    const expanded = renderToStaticMarkup(
      <StatusPanel
        name="Squirtle"
        level={5}
        needs={{ satiety: 15, hygiene: 45, happiness: 85 }}
        open
      />,
    )

    expect(expanded).toContain('aria-expanded="true"')
    expect(expanded).toContain('Saciedad')
    expect(expanded).toContain('Higiene')
    expect(expanded).toContain('Felicidad')
    expect(expanded).toContain('▲')
    expect(expanded).not.toContain('bg-rose-600')
  })
})

describe('DialogueBox', () => {
  it('renderiza como estado en vivo cuando no es interactivo y como botón cuando recibe onClick', () => {
    const staticBox = renderToStaticMarkup(
      <DialogueBox>¡Buenas noches! ¿Qué quieres hacer?</DialogueBox>,
    )
    const clickableBox = renderToStaticMarkup(
      <DialogueBox onClick={() => {}} animatedIndicator>
        ¡Hola! Soy el profesor Oak.
      </DialogueBox>,
    )
    const noIndicator = renderToStaticMarkup(
      <DialogueBox showIndicator={false}>Texto sin flecha</DialogueBox>,
    )

    expect(staticBox).toContain('role="status"')
    expect(staticBox).toContain('¡Buenas noches! ¿Qué quieres hacer?')
    expect(staticBox).toContain('▼')
    expect(staticBox).not.toContain('animate-ui-cursor-blink')

    expect(clickableBox).toContain('<button')
    expect(clickableBox).toContain('min-h-11')
    expect(clickableBox).toContain('animate-ui-cursor-blink')

    expect(noIndicator).not.toContain('▼')
  })
})

describe('ActionButton, CareActionButton y CareActionBar', () => {
  it('renderiza ActionButton habilitado, deshabilitado y con enfriamiento', () => {
    const enabled = renderToStaticMarkup(
      <ActionButton label="Dar calor" icon="flame" />,
    )
    const disabled = renderToStaticMarkup(
      <ActionButton label="Toca un huevo" disabled />,
    )
    const cooling = renderToStaticMarkup(
      <ActionButton label="Dar calor" icon="flame" cooldownMs={8 * 60_000} />,
    )

    expect(enabled).toContain('Dar calor')
    expect(enabled).toContain('<svg')
    expect(enabled).toContain('min-h-12')
    expect(enabled).not.toContain('disabled=""')

    expect(disabled).toContain('disabled=""')
    expect(disabled).toContain('Toca un huevo')

    expect(cooling).toContain('disabled=""')
    expect(cooling).toContain('8 min')
    expect(cooling).toContain('aria-label="Dar calor, disponible en 8 min"')
  })

  it('renderiza CareActionButton con estado normal, al máximo y en enfriamiento', () => {
    const normal = renderToStaticMarkup(<CareActionButton action="feed" />)
    const maxed = renderToStaticMarkup(
      <CareActionButton action="clean" atMax />,
    )
    const cooling = renderToStaticMarkup(
      <CareActionButton action="pet" cooldownMs={28 * 60_000} />,
    )

    expect(normal).toContain('Comer')
    expect(normal).toContain('min-h-[4.5rem]')
    expect(normal).not.toContain('disabled=""')

    expect(maxed).toContain('Limpiar')
    expect(maxed).toContain('Al máximo')
    expect(maxed).toContain('disabled=""')

    expect(cooling).toContain('Mimar')
    expect(cooling).toContain('28 min')
    expect(cooling).toContain('disabled=""')
  })

  it('renderiza CareActionBar con las 3 acciones y desactiva automáticamente las que están a 100 o bloqueadas', () => {
    const bar = renderToStaticMarkup(
      <CareActionBar
        needs={{ satiety: 70, hygiene: 100, happiness: 90 }}
        petCooldownMs={15 * 60_000}
        onAction={() => {}}
      />,
    )
    const allDisabled = renderToStaticMarkup(
      <CareActionBar
        needs={{ satiety: 50, hygiene: 50, happiness: 50 }}
        disabled
        onAction={() => {}}
      />,
    )

    expect(bar).toContain('role="group"')
    expect(bar).toContain('Comer')
    expect(bar).toContain('Limpiar')
    expect(bar).toContain('Al máximo')
    expect(bar).toContain('Mimar')
    expect(bar).toContain('15 min')
    expect(bar.match(/disabled=""/g)).toHaveLength(2)

    expect(allDisabled.match(/disabled=""/g)).toHaveLength(3)
  })
})
