import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  ActionButton,
  CareActionBar,
  CareActionButton,
  clampNeedValue,
  DialogueBox,
  DialogueSlot,
  formatClock,
  formatCooldown,
  getNeedStatus,
  hasCriticalNeed,
  hasHygieneWarning,
  NeedBar,
  PixelIcon,
  PokeballSpinner,
  SegmentedProgressBar,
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

  it('formatClock escribe el tiempo como un cronómetro, con minutos y segundos', () => {
    expect(formatClock(3_600_000)).toBe('60:00')
    expect(formatClock(3_150_000)).toBe('52:30')
    expect(formatClock(61_000)).toBe('01:01')
    // Los segundos se redondean hacia arriba: 00:00 solo cuando ya no falta nada.
    expect(formatClock(1)).toBe('00:01')
    expect(formatClock(0)).toBe('00:00')
    expect(formatClock(-100)).toBe('00:00')
    expect(formatClock(Number.NaN)).toBe('00:00')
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

  it('renderiza NeedBar con colores retro exactos, transición a saltos y atributos ARIA', () => {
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
    expect(highHtml).toContain('h-[14px]')
    expect(highHtml).toContain('border-[3px]')
    expect(highHtml).toContain('rounded-none')
    expect(highHtml).toContain('bg-[#4b4e61]')
    expect(highHtml).toContain('bg-[#3fae5a]')
    expect(highHtml).toContain('transition-need-bar')
    expect(highHtml).toContain('width:80%')

    expect(normalHtml).toContain('Felicidad')
    expect(normalHtml).toContain('bg-[#e8a91c]')
    expect(normalHtml).toContain('aria-valuetext="55 de 100"')

    expect(criticalHtml).toContain('bg-[#d9453d]')
    expect(criticalHtml).toContain('text-[#b3261e]')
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
    expect(hygieneSoft).toContain('bg-[#e8a91c]')

    expect(satietyNormal).not.toContain('Empieza a ensuciarse')
    expect(hygieneCritical).not.toContain('Empieza a ensuciarse')
    expect(hygieneCritical).toContain('bg-[#d9453d]')
  })

  it('acota valores fuera de rango al renderizar NeedBar', () => {
    const html = renderToStaticMarkup(<NeedBar need="satiety" value={140} />)
    expect(html).toContain('aria-valuenow="100"')
    expect(html).toContain('width:100%')
  })
})

describe('StatusPanel', () => {
  it('renderiza cerrado ajustado al contenido con Press Start 2P, flecha SVG y «!» rojo sin caja', () => {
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
    expect(healthyClosed).toContain('w-fit')
    expect(healthyClosed).toContain('font-pixel-title')
    expect(healthyClosed).toContain(
      'text-[clamp(10px,calc(4.29vw_-_3.7px),13px)]',
    )
    expect(healthyClosed).toContain('gap-[6px]')
    expect(healthyClosed).toContain('min-[360px]:gap-3')
    expect(healthyClosed).toContain('gap-1')
    expect(healthyClosed).toContain('min-[360px]:gap-2')
    expect(healthyClosed).toContain('Charmander')
    expect(healthyClosed).toContain('Nv.1')
    expect(healthyClosed).toContain('viewBox="0 0 14 8"')
    expect(healthyClosed).toContain('animate-ui-cursor-blink')
    expect(healthyClosed).not.toContain('text-[#b3261e]')
    expect(healthyClosed).not.toContain('Saciedad')

    expect(criticalClosed).toContain('Nv.3')
    expect(criticalClosed).toContain('text-[#b3261e]')
    expect(criticalClosed).not.toContain('bg-rose-600')
    expect(criticalClosed).toContain('Aviso: alguna necesidad está baja')

    expect(staticClosed).not.toContain('animate-ui-cursor-blink')
  })

  it('abierto, la flecha de cerrar también parpadea, salvo sin animación', () => {
    const needs = { satiety: 80, hygiene: 90, happiness: 75 }
    const animatedOpen = renderToStaticMarkup(
      <StatusPanel name="Squirtle" level={1} needs={needs} open />,
    )
    const staticOpen = renderToStaticMarkup(
      <StatusPanel
        name="Squirtle"
        level={1}
        needs={needs}
        open
        animated={false}
      />,
    )

    expect(animatedOpen).toContain('points="7,0 14,8 0,8"')
    expect(animatedOpen).toContain('animate-ui-cursor-blink')
    expect(staticOpen).not.toContain('animate-ui-cursor-blink')
  })

  it('renderiza abierto a todo lo ancho e incluye los valores en aria-label para lectores de pantalla', () => {
    const expanded = renderToStaticMarkup(
      <StatusPanel
        name="Squirtle"
        level={5}
        needs={{ satiety: 15, hygiene: 45, happiness: 85 }}
        open
      />,
    )

    expect(expanded).toContain('aria-expanded="true"')
    expect(expanded).toContain('w-full')
    expect(expanded).toContain(
      'aria-label="Squirtle, nivel 5. Saciedad 15, higiene 45, felicidad 85. Ocultar barras de necesidades"',
    )
    expect(expanded).toContain('Saciedad')
    expect(expanded).toContain('Higiene')
    expect(expanded).toContain('Felicidad')
    expect(expanded).toContain('points="7,0 14,8 0,8"')
  })

  it('pasa cada barra a su propia línea cuando el panel es estrecho', () => {
    const expanded = renderToStaticMarkup(
      <StatusPanel
        name="Squirtle"
        level={5}
        needs={{ satiety: 15, hygiene: 45, happiness: 85 }}
        open
      />,
    )

    expect(expanded).toContain('@container')
    expect(expanded).toContain('@max-[280px]:basis-full')
    expect(expanded).toContain('@max-[280px]:order-last')
  })
})

describe('DialogueBox', () => {
  it('oculta la flecha por defecto si no avanza y muestra flecha SVG parpadeante con onClick', () => {
    const staticBox = renderToStaticMarkup(
      <DialogueBox>¡Buenas noches! ¿Qué quieres hacer?</DialogueBox>,
    )
    const clickableBox = renderToStaticMarkup(
      <DialogueBox onClick={() => {}}>¡Hola! Soy el profesor Oak.</DialogueBox>,
    )
    const forcedIndicator = renderToStaticMarkup(
      <DialogueBox showIndicator>Con flecha manual</DialogueBox>,
    )
    const hiddenOnClickable = renderToStaticMarkup(
      <DialogueBox onClick={() => {}} showIndicator={false}>
        Sin flecha manual
      </DialogueBox>,
    )

    expect(staticBox).toContain('role="status"')
    expect(staticBox).toContain('font-pixel-body')
    expect(staticBox).toContain('¡Buenas noches! ¿Qué quieres hacer?')
    expect(staticBox).not.toContain('viewBox="0 0 14 8"')

    expect(clickableBox).toContain('<button')
    expect(clickableBox).toContain('min-h-11')
    expect(clickableBox).toContain('viewBox="0 0 14 8"')
    expect(clickableBox).toContain('animate-ui-cursor-blink')

    expect(forcedIndicator).toContain('viewBox="0 0 14 8"')
    expect(forcedIndicator).not.toContain('animate-ui-cursor-blink')
    expect(hiddenOnClickable).not.toContain('viewBox="0 0 14 8"')
  })
})

describe('DialogueSlot', () => {
  it('guarda el alto de la frase más larga con copias invisibles, y enseña su cuadro encima', () => {
    const markup = renderToStaticMarkup(
      <DialogueSlot reserve={['Frase corta.', 'Una frase bastante más larga.']}>
        <DialogueBox>Frase corta.</DialogueBox>
      </DialogueSlot>,
    )

    // Las copias no se ven ni las lee el lector de pantalla.
    expect(markup.split('aria-hidden="true" class="invisible').length - 1).toBe(
      2,
    )
    expect(markup).toContain('Una frase bastante más larga.')
    // Todo en la misma celda: el hueco mide lo que la más alta.
    expect(markup.split('col-start-1 row-start-1').length - 1).toBe(3)
    // Por defecto el cuadro se pega arriba.
    expect(markup).toContain('justify-start')
  })

  it('con align="bottom" el cuadro se apoya abajo y el hueco queda encima', () => {
    const markup = renderToStaticMarkup(
      <DialogueSlot reserve={['Frase.']} align="bottom">
        <DialogueBox>Frase.</DialogueBox>
      </DialogueSlot>,
    )

    expect(markup).toContain('justify-end')
  })

  it('las copias son texto quieto: sin máquina de escribir ni avisos repetidos para el lector de pantalla', () => {
    const markup = renderToStaticMarkup(
      <DialogueSlot reserve={['Una frase.', 'Otra frase distinta.']} />,
    )

    expect(markup).not.toContain('role="status"')
    expect(markup).not.toContain('sr-only')
    // Una sola vez cada frase: no hay copia para el lector ni hueco de letras por escribir.
    expect(markup.split('Otra frase distinta.').length - 1).toBe(1)
    // Con el mismo marco y letra que el cuadro, para que mida lo mismo.
    expect(markup).toContain('font-pixel-body')
    expect(markup).toContain('pr-9')
  })
})

describe('ActionButton, CareActionButton y CareActionBar', () => {
  it('renderiza ActionButton con tecla retro al pulsar y estilo deshabilitado con borde oscuro', () => {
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
    expect(enabled).toContain('font-pixel-body')
    expect(enabled).toContain('inset_0_-5px_0_0_#d9d2ba')
    // Al pulsarlo se encoge un poco, como si se hundiera (salvo con «reducir movimiento»).
    expect(enabled).toContain('active:scale-92')
    expect(enabled).toContain('motion-reduce:active:scale-100')
    // Se hunde deprisa y vuelve más despacio, para que se vea aunque el toque sea corto.
    expect(enabled).toContain('active:duration-75')
    expect(enabled).toContain('duration-200')
    expect(enabled).toContain('min-h-12')
    expect(enabled).not.toContain('disabled=""')

    expect(disabled).toContain('disabled=""')
    expect(disabled).toContain('border-[#66666d]')
    expect(disabled).toContain('bg-[#cfcabb]')
    expect(disabled).toContain('text-[#5a5b66]')

    expect(cooling).toContain('disabled=""')
    // En pantalla, como un cronómetro; el lector de pantalla lo dice en minutos.
    expect(cooling).toContain('· 08:00')
    expect(cooling).toContain('aria-label="Dar calor, disponible en 8 min"')
  })

  it('con onDisabledClick, el ActionButton desactivado se ve igual pero se puede tocar', () => {
    const markup = renderToStaticMarkup(
      <ActionButton
        label="Dar calor"
        cooldownMs={8 * 60_000}
        onDisabledClick={() => {}}
      />,
    )

    expect(markup).not.toContain('disabled=""')
    expect(markup).toContain('aria-disabled="true"')
    expect(markup).toContain('bg-[#cfcabb]')
    expect(markup).toContain('aria-label="Dar calor, disponible en 8 min"')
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
    expect(normal).toContain('min-h-19')
    expect(normal).toContain('inset_0_-5px_0_0_#d9d2ba')
    expect(normal).not.toContain('disabled=""')

    expect(maxed).toContain('Limpiar')
    // Al máximo solo se desactiva: sin segunda línea, para que no cambie de tamaño.
    expect(maxed).not.toContain('Al máximo')
    expect(maxed).toContain('aria-label="Limpiar, al máximo"')
    expect(maxed).toContain('disabled=""')
    expect(maxed).toContain('bg-[#cfcabb]')

    expect(cooling).toContain('Mimar')
    expect(cooling).toContain('28 min')
    expect(cooling).toContain('disabled=""')

    // Con los minutos, el icono sube y encoge para que el botón no cambie de alto.
    expect(cooling).toContain('h-5.5 w-5.5')
    expect(cooling).toContain('pt-1 pb-1')
    expect(normal).toContain('h-7 w-7')
    expect(normal).toContain('pt-2.5 pb-3')
    expect(maxed).toContain('h-7 w-7')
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
    expect(bar).toContain('aria-label="Limpiar, al máximo"')
    expect(bar).toContain('Mimar')
    expect(bar).toContain('15 min')
    expect(bar.match(/disabled=""/g)).toHaveLength(2)

    expect(allDisabled.match(/disabled=""/g)).toHaveLength(3)

    // Mimar no se desactiva al 100 %: siempre viene bien.
    const fullHappiness = renderToStaticMarkup(
      <CareActionBar
        needs={{ satiety: 50, hygiene: 50, happiness: 100 }}
        onAction={() => {}}
      />,
    )
    expect(fullHappiness).not.toContain('al máximo')
    expect(fullHappiness).not.toContain('disabled=""')
  })
})

describe('tocar en toda la pantalla para pasar el texto', () => {
  // El iPhone mira a 4 px del borde de arriba para elegir el color de la franja (#107).
  it.each([
    ['con botón', () => {}],
    ['mientras se escribe', undefined],
  ])('%s, deja libre el borde de arriba', (_, onClick) => {
    const markup = renderToStaticMarkup(
      <DialogueBox tapAnywhere onClick={onClick}>
        Hola
      </DialogueBox>,
    )

    expect(markup).toContain('after:fixed after:inset-0 after:top-2')
  })
})

describe('PokeballSpinner', () => {
  it('gira por defecto y queda quieta cuando spinning es false', () => {
    const spinning = renderToStaticMarkup(<PokeballSpinner />)
    const stopped = renderToStaticMarkup(<PokeballSpinner spinning={false} />)

    expect(spinning).toContain('shape-rendering="crispEdges"')
    expect(spinning).toContain('aria-hidden="true"')
    expect(spinning).toContain('animate-pokeball-spin')
    expect(stopped).not.toContain('animate-pokeball-spin')
  })
})

describe('SegmentedProgressBar', () => {
  it('pinta 10 bloques por defecto y enciende los primeros filled', () => {
    const markup = renderToStaticMarkup(
      <SegmentedProgressBar filled={3} label="Actualizando" />,
    )

    expect(markup).toContain('role="progressbar"')
    expect(markup).toContain('aria-label="Actualizando"')
    expect(markup).toContain('aria-valuemin="0"')
    expect(markup).toContain('aria-valuemax="10"')
    expect(markup).toContain('aria-valuenow="3"')
    expect(markup.match(/data-filled="true"/g)).toHaveLength(3)
    expect(markup.match(/data-filled="false"/g)).toHaveLength(7)
  })

  it('acota valores fuera de rango y no finitos', () => {
    const over = renderToStaticMarkup(
      <SegmentedProgressBar filled={20} total={6} />,
    )
    const invalid = renderToStaticMarkup(
      <SegmentedProgressBar filled={Number.NaN} total={0} />,
    )

    expect(over).toContain('aria-valuemax="6"')
    expect(over).toContain('aria-valuenow="6"')
    expect(invalid).toContain('aria-valuemax="1"')
    expect(invalid).toContain('aria-valuenow="0"')
  })
})
