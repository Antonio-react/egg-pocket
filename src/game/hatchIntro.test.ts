import { describe, expect, it } from 'vitest'
import { getHatchIntroMessages } from './hatchIntro.ts'

describe('getHatchIntroMessages', () => {
  it('felicita, explica cómo cuidarlo, desea una buena aventura y se despide', () => {
    expect(getHatchIntroMessages('Antonio', 'squirtle')).toEqual([
      '¡Enhorabuena, Antonio! ¡Tu Squirtle ya ha salido del cascarón!',
      'A partir de hoy cuidarás de él. Sus barras te dirán lo que necesita.',
      'Si tiene hambre, dale de comer. Si está sucio, límpialo. Y dale mucho cariño.',
      '¡Espero que lo paséis muy bien juntos en vuestra nueva aventura!',
      'Pasaré de vez en cuando a ver cómo estáis. ¡Hasta pronto, Antonio!',
    ])
  })

  it('usa el nombre del jugador y la especie que ha nacido', () => {
    expect(getHatchIntroMessages('Ana', 'charmander')[0]).toBe(
      '¡Enhorabuena, Ana! ¡Tu Charmander ya ha salido del cascarón!',
    )
  })
})
