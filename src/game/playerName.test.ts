import { describe, expect, it } from 'vitest'
import {
  isValidPlayerName,
  normalizePlayerName,
  PLAYER_NAME_MAX_LENGTH,
  PLAYER_NAME_MIN_LENGTH,
} from './playerName.ts'

describe('límites del nombre', () => {
  it('va de 3 a 12 caracteres', () => {
    expect(PLAYER_NAME_MIN_LENGTH).toBe(3)
    expect(PLAYER_NAME_MAX_LENGTH).toBe(12)
  })
})

describe('normalizePlayerName', () => {
  it('deja igual un nombre que ya está bien', () => {
    expect(normalizePlayerName('Ana María')).toBe('Ana María')
  })

  it('quita los espacios del principio y del final', () => {
    expect(normalizePlayerName('  Ana  ')).toBe('Ana')
  })

  it('deja un solo espacio entre palabras', () => {
    expect(normalizePlayerName('Ana    María')).toBe('Ana María')
  })

  it('convierte en texto vacío un nombre hecho solo de espacios', () => {
    expect(normalizePlayerName('     ')).toBe('')
  })

  it('une la tilde con su letra si llegan como dos caracteres', () => {
    expect(normalizePlayerName('Jose\u0301')).toBe('Jos\u00e9')
  })
})

describe('isValidPlayerName', () => {
  it.each([
    ['tiene 3 letras justas', 'Ana'],
    ['tiene 12 letras justas', 'Hermenegildo'],
    ['tiene un espacio en medio', 'Ana María'],
    ['llega a 12 contando el espacio', 'José Antonio'],
    ['lleva tildes y ñ', 'Íñigo'],
    ['tiene espacios de más que se corrigen solos', '  Ana    María  '],
  ])('acepta el nombre si %s', (_case, name) => {
    expect(isValidPlayerName(name)).toBe(true)
  })

  it.each([
    ['está vacío', ''],
    ['solo tiene espacios', '     '],
    ['tiene 2 letras', 'Al'],
    ['tiene 2 letras y espacios alrededor', ' Al '],
    ['pasa de 12 contando el espacio', 'María Antonia'],
    ['tiene números', 'Ana123'],
    ['tiene símbolos', 'Ana!'],
    ['tiene emojis', 'Ana🔥'],
  ])('rechaza el nombre si %s', (_case, name) => {
    expect(isValidPlayerName(name)).toBe(false)
  })
})
