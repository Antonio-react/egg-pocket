import { describe, expect, it } from 'vitest'
import { getEggIntroMessages } from './eggIntro.ts'

describe('getEggIntroMessages', () => {
  it('explica cómo cuidar el huevo y se despide', () => {
    expect(getEggIntroMessages('Antonio', 'charmander')).toEqual([
      '¡Buena elección, Antonio! Este huevo de Charmander ya es tuyo.',
      'Nacerá en una hora. Si le das calor, nacerá 5 minutos antes.',
      'El fuego tarda 10 minutos en apagarse. Después, podrás darle calor otra vez.',
      'Cuídalo bien. ¡Tu aventura está a punto de comenzar!',
      'Vendré a ver cómo os va. ¡Hasta pronto, Antonio!',
    ])
  })

  it('usa el nombre del jugador y la especie elegida', () => {
    expect(getEggIntroMessages('Ana', 'squirtle')[0]).toBe(
      '¡Buena elección, Ana! Este huevo de Squirtle ya es tuyo.',
    )
  })
})
