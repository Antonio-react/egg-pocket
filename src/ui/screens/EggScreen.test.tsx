import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createEgg, warmEgg } from '../../game/egg.ts'
import {
  EGG_COLD_MESSAGE,
  EGG_HATCHING_MESSAGE,
  EGG_WARM_MESSAGE,
} from '../../game/eggMessage.ts'
import type { EggState } from '../../game/types.ts'
// El CSS como texto, para comprobar las animaciones.
import css from '../../index.css?raw'
import { EggScreen } from './EggScreen.tsx'
import eggScreenSource from './EggScreen.tsx?raw'
import { BOTTOM_BAR_CLASS } from './metadata.ts'

const NOW = 1_700_000_000_000

/** Cuántas veces sale un texto en el HTML. */
function countOf(markup: string, text: string): number {
  return markup.split(text).length - 1
}

function renderEgg(egg: EggState, now = NOW): string {
  return renderToStaticMarkup(
    <EggScreen
      species="squirtle"
      egg={egg}
      now={now}
      onWarm={() => {}}
      onHatch={() => {}}
    />,
  )
}

describe('EggScreen', () => {
  it('enseña el huevo de su especie en el paisaje de noche', () => {
    const markup = renderEgg(createEgg(NOW))

    expect(markup).toContain('data-species="squirtle"')
    expect(markup).toContain('data-time-of-day="night"')
    expect(markup).toContain('alt="Huevo de Squirtle"')
  })

  it('con el fuego apagado, anima a dar calor y el botón se puede pulsar', () => {
    const markup = renderEgg(createEgg(NOW))

    expect(markup).toContain('alt="Fogata apagada"')
    expect(markup).toContain(EGG_COLD_MESSAGE)
    expect(markup).toContain('Dar calor')
    expect(markup).not.toContain('disabled')
  })

  it('con la app instalada, «Dar calor» no queda pegado al borde de abajo', () => {
    expect(renderEgg(createEgg(NOW))).toContain(BOTTOM_BAR_CLASS)
  })

  // El hueco de abajo sale solo del margen común: así acaba donde los de la casa.
  it('«Dar calor» acaba a la misma altura que los botones de la casa', () => {
    expect(renderEgg(createEgg(NOW))).toMatch(
      /class="flex flex-col gap-3 *"><p[^>]*>Nacerá en/,
    )
  })

  it('con el huevo listo, el cuadro de abajo sube lo mismo que el botón', () => {
    const markup = renderEgg(createEgg(NOW), NOW + 2 * 60 * 60_000)

    expect(markup).toContain('bottom-[calc(1rem+env(safe-area-inset-bottom))]')
  })

  it('los cuadros de texto se ajustan a su frase, sin alto fijo', () => {
    const markup = renderEgg(createEgg(NOW))

    expect(markup).toContain('min-h-0!')
  })

  it('con el fuego encendido, el botón está desactivado, dice cuánto falta y no hay cuadro de texto', () => {
    const egg = warmEgg(createEgg(NOW), NOW)
    const markup = renderEgg(egg, NOW + 60_000)

    expect(markup).toContain('alt="Fogata encendida"')
    expect(markup).toContain('aria-disabled="true"')
    expect(markup).toContain('Dar calor, disponible en 9 min')
    // La explicación solo sale al tocar el botón desactivado: aquí solo está
    // la copia invisible que guarda el hueco.
    expect(countOf(markup, EGG_WARM_MESSAGE)).toBe(1)
  })

  it('guarda el hueco del cuadro con todas las frases, invisibles, para que el paisaje no salte', () => {
    const markup = renderEgg(createEgg(NOW))

    expect(markup).toContain('aria-hidden="true" class="invisible')
    // Cada copia escribe su frase 1 vez. La del frío sale además a la vista, en
    // un cuadro que la escribe 2 (una para el lector de pantalla y otra en pantalla).
    expect(countOf(markup, EGG_WARM_MESSAGE)).toBe(1)
    expect(countOf(markup, EGG_HATCHING_MESSAGE)).toBe(1)
    expect(countOf(markup, EGG_COLD_MESSAGE)).toBe(3)
  })

  it('dice cuánto falta para que nazca como un cronómetro, redondeando hacia arriba', () => {
    const egg = createEgg(NOW)

    // Los números van en su propia caja, para poder latir con el fuego.
    expect(renderEgg(egg)).toMatch(/Nacerá en <span[^>]*>60:00<\/span>/)
    expect(renderEgg(egg, egg.hatchAt - 61_000)).toContain('01:01')
    expect(renderEgg(egg, egg.hatchAt - 30_000)).toContain('00:30')
  })

  it('con el fuego encendido, la cuenta baja 1,5 veces más deprisa', () => {
    const egg = warmEgg(createEgg(NOW), NOW)

    expect(renderEgg(egg, NOW + 60_000)).toContain('58:30')
  })

  it('con el fuego encendido, los números de la cuenta laten en naranja', () => {
    const lit = renderEgg(warmEgg(createEgg(NOW), NOW), NOW + 60_000)
    const cold = renderEgg(createEgg(NOW))

    expect(lit).toMatch(/class="[^"]*animate-egg-clock-warm[^"]*">58:30</)
    expect(cold).not.toContain('animate-egg-clock-warm')
  })

  describe('últimos minutos', () => {
    const MINUTE = 60_000
    /** Instante en que al huevo creado en NOW le falta `left` para nacer. */
    const at = (left: number) => NOW + 60 * MINUTE - left
    /** Las clases del número de la cuenta. */
    const clockClass = (markup: string) =>
      markup.match(/Nacerá en <span class="([^"]*)">/)?.[1] ?? ''

    it('en los últimos 15 minutos, sin fuego, los números se quedan en naranja', () => {
      const cls = clockClass(renderEgg(createEgg(NOW), at(12 * MINUTE)))

      expect(cls).toContain('text-[#ff9a1f]')
      expect(cls).not.toContain('animate-')
    })

    it('en los últimos 15 minutos, con fuego, pasan de naranja a rojizo', () => {
      const egg = warmEgg(createEgg(NOW), at(12 * MINUTE))

      const cls = clockClass(renderEgg(egg, at(12 * MINUTE) + MINUTE))

      expect(cls).toContain('animate-egg-clock-hot')
      expect(cls).not.toContain('animate-egg-clock-warm')
    })

    it('en los últimos 5 minutos, sin fuego, laten en naranja, suave y despacio', () => {
      const cls = clockClass(renderEgg(createEgg(NOW), at(4.5 * MINUTE)))

      expect(cls).toContain('text-[#ff9a1f]')
      expect(cls).toContain('animate-egg-clock-beat')
      expect(cls).toContain('[--beat-duration:1.6s]')
      expect(cls).toContain('[--beat-scale:1.08]')
    })

    it('con fuego, en los últimos 5 minutos laten en rojizo fijo', () => {
      const egg = warmEgg(createEgg(NOW), at(5 * MINUTE))

      const cls = clockClass(renderEgg(egg, at(5 * MINUTE) + 20_000))

      expect(cls).toContain('text-[#ff4d12]')
      expect(cls).toContain('animate-egg-clock-beat')
      expect(cls).not.toContain('animate-egg-clock-hot')
    })

    it('el latido se acelera cada minuto y en el último crece un 16 %', () => {
      const beat = (left: number) =>
        clockClass(renderEgg(createEgg(NOW), at(left)))

      expect(beat(3.5 * MINUTE)).toContain('[--beat-duration:1.4s]')
      expect(beat(2.5 * MINUTE)).toContain('[--beat-duration:1.2s]')
      expect(beat(1.5 * MINUTE)).toContain('[--beat-duration:1s]')
      expect(beat(1.5 * MINUTE)).toContain('[--beat-scale:1.08]')
      expect(beat(30_000)).toContain('[--beat-duration:0.8s]')
      expect(beat(30_000)).toContain('[--beat-scale:1.16]')
    })

    it('con más de 15 minutos y sin fuego, los números siguen grises, sin color ni latido', () => {
      const markup = renderEgg(createEgg(NOW), at(20 * MINUTE))

      expect(markup).toMatch(/Nacerá en <span>20:00<\/span>/)
    })

    it('con más de 15 minutos y fuego, solo el cambio de amarillo a rojizo de siempre', () => {
      const egg = warmEgg(createEgg(NOW), at(30 * MINUTE))

      const cls = clockClass(renderEgg(egg, at(30 * MINUTE) + MINUTE))

      expect(cls).toBe('animate-egg-clock-warm')
    })

    it('justo con 15:00 ya se pone naranja', () => {
      const markup = renderEgg(createEgg(NOW), at(15 * MINUTE))

      expect(markup).toMatch(
        /Nacerá en <span class="text-\[#ff9a1f\]">15:00<\/span>/,
      )
    })

    it('en los últimos 15 minutos con fuego no pasa por el amarillo ni late', () => {
      const egg = warmEgg(createEgg(NOW), at(12 * MINUTE))

      const cls = clockClass(renderEgg(egg, at(12 * MINUTE) + MINUTE))

      expect(cls).toBe('animate-egg-clock-hot')
    })

    it('en los últimos 5 minutos solo late: no cambia de color', () => {
      const cold = clockClass(renderEgg(createEgg(NOW), at(3 * MINUTE)))
      const egg = warmEgg(createEgg(NOW), at(5 * MINUTE))
      const lit = clockClass(renderEgg(egg, at(5 * MINUTE) + 20_000))

      for (const cls of [cold, lit]) {
        expect(cls).not.toContain('animate-egg-clock-warm')
        expect(cls).not.toContain('animate-egg-clock-hot')
      }
    })

    it('cada minuto lleva una sola velocidad y un solo tamaño', () => {
      for (const left of [4.5, 3.5, 2.5, 1.5, 0.5]) {
        const cls = clockClass(renderEgg(createEgg(NOW), at(left * MINUTE)))

        expect(cls.match(/--beat-duration/g)).toHaveLength(1)
        expect(cls.match(/--beat-scale/g)).toHaveLength(1)
      }
    })

    it('el latido es igual con fuego y sin fuego: solo cambia el color', () => {
      const cold = clockClass(renderEgg(createEgg(NOW), at(30_000)))
      // Fuego encendido con 1 minuto: a los 20 s reales faltan 30 s.
      const egg = warmEgg(createEgg(NOW), at(MINUTE))
      const lit = clockClass(renderEgg(egg, at(MINUTE) + 20_000))

      expect(lit.replace('text-[#ff4d12]', 'text-[#ff9a1f]')).toBe(cold)
    })

    it('el número sigue mostrando el tiempo que falta mientras late', () => {
      const markup = renderEgg(createEgg(NOW), at(4.5 * MINUTE))

      expect(markup).toMatch(/animate-egg-clock-beat[^"]*">04:30<\/span>/)
    })

    it('al nacer, la cuenta escondida ya no late', () => {
      const egg = createEgg(NOW)

      const markup = renderEgg(egg, egg.hatchAt)

      expect(markup).not.toContain('animate-egg-clock-beat')
      expect(markup).not.toContain('animate-egg-clock-hot')
    })
  })

  describe('animaciones de la cuenta en el CSS', () => {
    /** El bloque de una regla o de unos fotogramas, hasta su llave de cierre. */
    const block = (start: string) => {
      const from = css.indexOf(start)
      expect(from).toBeGreaterThanOrEqual(0)
      let depth = 0
      for (let i = css.indexOf('{', from); i < css.length; i++) {
        if (css[i] === '{') depth++
        if (css[i] === '}' && --depth === 0) return css.slice(from, i + 1)
      }
      return ''
    }

    it('con fuego en los últimos 15 minutos va de naranja a rojizo, sin amarillo', () => {
      const frames = block('@keyframes egg-clock-hot')

      expect(frames).toContain('#ff9a1f')
      expect(frames).toContain('#ff4d12')
      expect(frames).not.toContain('#ffd23f')
    })

    it('el latido usa la velocidad y el tamaño que pone cada minuto', () => {
      expect(block('@keyframes egg-clock-beat')).toContain(
        'scale(var(--beat-scale))',
      )
      expect(block('.animate-egg-clock-beat {')).toContain(
        'var(--beat-duration)',
      )
    })

    it('con «reducir movimiento» no cambia de color ni late', () => {
      const reduced = css
        .split('@media (prefers-reduced-motion: reduce)')
        .slice(1)
        .join('')

      for (const name of ['warm', 'hot', 'beat']) {
        const rule = reduced.slice(
          reduced.indexOf(`.animate-egg-clock-${name} {`),
        )
        expect(rule.slice(0, rule.indexOf('}'))).toContain('animation: none')
      }
    })
  })

  it('cuando llega la hora, quita el botón y deja tocar el huevo', () => {
    const egg = createEgg(NOW)
    const markup = renderEgg(egg, egg.hatchAt)

    // Una frase seguida, como las demás, para que se escriba letra a letra.
    expect(markup).toContain(EGG_HATCHING_MESSAGE)
    expect(markup).not.toContain('flex-1 text-center')
    expect(markup).toContain('Huevo de Squirtle listo para eclosionar')
    expect(markup).toContain('aria-label="Abrir el huevo"')
    // El botón y la cuenta se esconden, pero guardan su sitio.
    expect(markup).toMatch(
      /aria-hidden="true" class="[^"]*invisible[^"]*"><p[^>]*>Nacerá en/,
    )
    // Ya no queda nada debajo: el cuadro baja al fondo.
    expect(markup).toContain('absolute inset-x-4 bottom-[calc(1rem+')
  })

  it('al llegar la hora el fuego se apaga, aunque le quedaran minutos, para que no se queme al nacer', () => {
    const original = createEgg(NOW)
    const egg = warmEgg(original, original.hatchAt - 8 * 60_000)
    const markup = renderEgg(egg, original.hatchAt)

    expect(markup).toContain('aria-label="Abrir el huevo"')
    expect(markup).toContain('alt="Fogata apagada"')
  })

  // Solo sale al tocar el huevo, así que aquí se mira en el código dónde está.
  it('el destello va en la parte de abajo, fuera del paisaje y detrás del cuadro', () => {
    const bottom =
      eggScreenSource.match(/const bottom = \(([\s\S]*?)\n {2}\)\n/)?.[1] ?? ''

    expect(bottom).toMatch(/\{hatching && \(\s*<div[^>]*animate-hatch-flash/)
    expect(bottom.indexOf('animate-hatch-flash')).toBeLessThan(
      bottom.indexOf('<DialogueSlot'),
    )
  })

  it('el huevo no se puede tocar antes de la hora', () => {
    expect(renderEgg(createEgg(NOW))).not.toContain('Abrir el huevo')
  })
})
