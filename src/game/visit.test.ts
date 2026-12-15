import { describe, expect, it } from 'vitest'
import { GREETING_AFTER_MS, shouldGreet } from './visit.ts'

const LAST_VISIT = 1_000_000

describe('GREETING_AFTER_MS', () => {
  it('equivale a 3 horas', () => {
    expect(GREETING_AFTER_MS).toBe(10_800_000)
  })
})

describe('shouldGreet', () => {
  it('no saluda si se acaba de entrar', () => {
    expect(shouldGreet(LAST_VISIT, LAST_VISIT)).toBe(false)
  })

  it('no saluda un milisegundo antes de las 3 horas', () => {
    expect(shouldGreet(LAST_VISIT, LAST_VISIT + GREETING_AFTER_MS - 1)).toBe(
      false,
    )
  })

  it('saluda justo a las 3 horas de la última visita', () => {
    expect(shouldGreet(LAST_VISIT, LAST_VISIT + GREETING_AFTER_MS)).toBe(true)
  })

  it('saluda cuando ha pasado un día entero', () => {
    expect(shouldGreet(LAST_VISIT, LAST_VISIT + 8 * GREETING_AFTER_MS)).toBe(
      true,
    )
  })

  it('no saluda si la hora del móvil se ha atrasado', () => {
    expect(shouldGreet(LAST_VISIT, LAST_VISIT - GREETING_AFTER_MS)).toBe(false)
  })
})
