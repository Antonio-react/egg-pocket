import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createEgg, warmEgg } from '../../game/egg.ts'
import {
  EGG_COLD_MESSAGE,
  EGG_HATCHING_ACTION,
  EGG_HATCHING_NOTICE,
  EGG_WARM_MESSAGE,
} from '../../game/eggMessage.ts'
import type { EggState } from '../../game/types.ts'
import { EggScreen } from './EggScreen.tsx'

const NOW = 1_700_000_000_000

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
    // La explicación solo sale al tocar el botón desactivado.
    expect(markup).not.toContain(EGG_WARM_MESSAGE)
    expect(markup).not.toContain('role="status"')
  })

  it('dice cuánto falta para que nazca, redondeando hacia arriba', () => {
    const egg = createEgg(NOW)

    expect(renderEgg(egg)).toContain('Nacerá en 60 min')
    expect(renderEgg(egg, egg.hatchAt - 61_000)).toContain('Nacerá en 2 min')
    expect(renderEgg(egg, egg.hatchAt - 30_000)).toContain('Nacerá en 30 s')
  })

  it('cuando llega la hora, quita el botón y deja tocar el huevo', () => {
    const egg = createEgg(NOW)
    const markup = renderEgg(egg, egg.hatchAt)

    expect(markup).toContain(EGG_HATCHING_NOTICE)
    expect(markup).toContain(EGG_HATCHING_ACTION)
    expect(markup).toContain('flex-1 text-center')
    expect(markup).toContain('Huevo de Squirtle listo para eclosionar')
    expect(markup).toContain('aria-label="Abrir el huevo"')
    expect(markup).not.toContain('Dar calor')
    expect(markup).not.toContain('Nacerá en')
  })

  it('al llegar la hora el fuego se apaga, aunque le quedaran minutos, para que no se queme al nacer', () => {
    const original = createEgg(NOW)
    const egg = warmEgg(original, original.hatchAt - 8 * 60_000)
    const markup = renderEgg(egg, original.hatchAt)

    expect(markup).toContain('aria-label="Abrir el huevo"')
    expect(markup).toContain('alt="Fogata apagada"')
    expect(markup).not.toContain('Dar calor')
  })

  it('el huevo no se puede tocar antes de la hora', () => {
    expect(renderEgg(createEgg(NOW))).not.toContain('Abrir el huevo')
  })
})
