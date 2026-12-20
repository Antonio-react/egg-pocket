import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createEgg, warmEgg } from '../../game/egg.ts'
import {
  EGG_COLD_MESSAGE,
  EGG_HATCHING_MESSAGE,
  EGG_WARM_MESSAGE,
} from '../../game/eggMessage.ts'
import type { EggState } from '../../game/types.ts'
import { EggScreen } from './EggScreen.tsx'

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
    expect(markup).toContain('absolute inset-x-4 bottom-4')
  })

  it('al llegar la hora el fuego se apaga, aunque le quedaran minutos, para que no se queme al nacer', () => {
    const original = createEgg(NOW)
    const egg = warmEgg(original, original.hatchAt - 8 * 60_000)
    const markup = renderEgg(egg, original.hatchAt)

    expect(markup).toContain('aria-label="Abrir el huevo"')
    expect(markup).toContain('alt="Fogata apagada"')
  })

  it('el huevo no se puede tocar antes de la hora', () => {
    expect(renderEgg(createEgg(NOW))).not.toContain('Abrir el huevo')
  })
})
