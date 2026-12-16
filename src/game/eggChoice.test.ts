import { describe, expect, it } from 'vitest'
import { getEggChoiceMessage } from './eggChoice.ts'

describe('getEggChoiceMessage', () => {
  it('invita a elegir, por el nombre, si todavía no hay ningún huevo elegido', () => {
    expect(getEggChoiceMessage('Antonio', null)).toBe(
      '¡Encantado, Antonio! Aquí tienes tres huevos. Elige el que quieras cuidar.',
    )
  })

  it('describe el huevo elegido', () => {
    expect(getEggChoiceMessage('Antonio', 'bulbasaur')).toBe(
      '¡El huevo de Bulbasaur, de tipo planta! Es tranquilo y aguanta mucho. ¿Te lo quedas?',
    )
    expect(getEggChoiceMessage('Antonio', 'charmander')).toBe(
      '¡El huevo de Charmander, de tipo fuego! Es rápido y pega fuerte. ¿Te lo quedas?',
    )
    expect(getEggChoiceMessage('Antonio', 'squirtle')).toBe(
      '¡El huevo de Squirtle, de tipo agua! Su caparazón lo protege muy bien. ¿Te lo quedas?',
    )
  })
})
