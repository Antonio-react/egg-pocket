import { describe, expect, it } from 'vitest'
import { WARM_COOLDOWN_MS, createEgg, warmEgg } from './egg.ts'
import {
  EGG_COLD_MESSAGE,
  EGG_HATCHING_ACTION,
  EGG_HATCHING_MESSAGE,
  EGG_HATCHING_NOTICE,
  EGG_HATCHING_PROGRESS_MESSAGE,
  getBornMessage,
  EGG_WARM_MESSAGE,
  getEggMessage,
} from './eggMessage.ts'

const NOW = 1_000_000

describe('getEggMessage', () => {
  it('anima a dar calor si el fuego está apagado', () => {
    const egg = createEgg(NOW)

    expect(getEggMessage(egg, NOW)).toBe(EGG_COLD_MESSAGE)
  })

  it('pide esperar mientras el fuego sigue caliente', () => {
    const egg = warmEgg(createEgg(NOW), NOW)

    expect(getEggMessage(egg, NOW + 1000)).toBe(EGG_WARM_MESSAGE)
  })

  it('vuelve a animar a dar calor cuando pasan exactamente 10 minutos', () => {
    const egg = warmEgg(createEgg(NOW), NOW)

    expect(getEggMessage(egg, NOW + WARM_COOLDOWN_MS)).toBe(EGG_COLD_MESSAGE)
  })

  it('avisa de que el huevo se mueve a la hora de eclosión', () => {
    const egg = createEgg(NOW)

    expect(getEggMessage(egg, egg.hatchAt)).toBe(EGG_HATCHING_MESSAGE)
  })

  it('avisa de que el huevo se mueve aunque el fuego siga caliente', () => {
    const original = createEgg(NOW)
    const egg = warmEgg(original, original.hatchAt - 8 * 60 * 1000)

    expect(getEggMessage(egg, original.hatchAt)).toBe(EGG_HATCHING_MESSAGE)
  })
})

describe('frases de la eclosión', () => {
  it('dicen que el huevo está eclosionando y, al final, quién ha salido', () => {
    expect(EGG_HATCHING_PROGRESS_MESSAGE).toBe('¡El huevo está eclosionando!')
    expect(getBornMessage('Squirtle')).toBe('¡Squirtle ha salido del cascarón!')
  })
})

describe('frases del huevo', () => {
  it('coinciden con el documento de diseño', () => {
    expect(EGG_COLD_MESSAGE).toBe(
      'El huevo está frío. ¡Dale calor para que nazca antes!',
    )
    expect(EGG_WARM_MESSAGE).toBe(
      'El fuego todavía está caliente. Espera a que se apague para encenderlo.',
    )
    expect(EGG_HATCHING_MESSAGE).toBe('¡Algo se mueve dentro! Tócalo.')
  })

  it('la frase de la eclosión se parte en aviso y acción, para separarlas en pantalla', () => {
    expect(EGG_HATCHING_NOTICE).toBe('¡Algo se mueve dentro!')
    expect(EGG_HATCHING_ACTION).toBe('Tócalo.')
    expect(EGG_HATCHING_MESSAGE).toBe(
      `${EGG_HATCHING_NOTICE} ${EGG_HATCHING_ACTION}`,
    )
  })
})
