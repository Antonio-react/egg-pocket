import { describe, expect, it } from 'vitest'
import type { MoonPhaseId } from './types.ts'
import {
  KNOWN_NEW_MOON_MS,
  MOON_PHASES,
  SYNODIC_MONTH_MS,
  getMoonPhase,
  getMoonPhaseById,
} from './moon.ts'

describe('moon', () => {
  it('define las 8 fases con sus etiquetas exactas en español', () => {
    expect(MOON_PHASES.map((phase) => phase.label)).toEqual([
      'Nueva',
      'Creciente',
      'Cuarto creciente',
      'Casi llena',
      'Llena',
      'Empieza a menguar',
      'Cuarto menguante',
      'Menguante',
    ])
  })

  it('devuelve luna nueva en la época de referencia', () => {
    const phase = getMoonPhase(KNOWN_NEW_MOON_MS)
    expect(phase).toEqual({
      id: 'new',
      label: 'Nueva',
      phaseIndex: 0,
      phaseDeg: 0,
      illuminationPercent: 0,
      waxing: true,
    })
  })

  it('devuelve luna llena a mitad del ciclo sinódico', () => {
    const phase = getMoonPhase(KNOWN_NEW_MOON_MS + SYNODIC_MONTH_MS / 2)
    expect(phase.id).toBe('full')
    expect(phase.label).toBe('Llena')
    expect(phase.phaseIndex).toBe(4)
    expect(phase.phaseDeg).toBe(180)
    expect(phase.illuminationPercent).toBe(100)
  })

  it('devuelve cuarto creciente y cuarto menguante en los cuartos exactos', () => {
    const firstQuarter = getMoonPhase(KNOWN_NEW_MOON_MS + SYNODIC_MONTH_MS / 4)
    expect(firstQuarter.id).toBe('first-quarter')
    expect(firstQuarter.label).toBe('Cuarto creciente')
    expect(firstQuarter.waxing).toBe(true)
    expect(firstQuarter.illuminationPercent).toBe(50)

    const lastQuarter = getMoonPhase(
      KNOWN_NEW_MOON_MS + (SYNODIC_MONTH_MS * 3) / 4,
    )
    expect(lastQuarter.id).toBe('last-quarter')
    expect(lastQuarter.label).toBe('Cuarto menguante')
    expect(lastQuarter.waxing).toBe(false)
    expect(lastQuarter.illuminationPercent).toBe(50)
  })

  it('coincide con fechas astronómicas reales conocidas', () => {
    // Eclipse solar total del 8 de abril de 2024 (luna nueva)
    const eclipse2024 = Date.UTC(2024, 3, 8, 18, 21, 0)
    expect(getMoonPhase(eclipse2024).id).toBe('new')

    // Luna llena del 3 de enero de 2026
    const fullMoon2026 = Date.UTC(2026, 0, 3, 10, 3, 0)
    expect(getMoonPhase(fullMoon2026).id).toBe('full')
  })

  it('maneja fechas anteriores al año 2000 con módulo positivo', () => {
    const phase = getMoonPhase(KNOWN_NEW_MOON_MS - SYNODIC_MONTH_MS / 2)
    expect(phase.id).toBe('full')
    expect(phase.phaseDeg).toBe(180)
    expect(phase.illuminationPercent).toBe(100)
  })

  it('permite obtener cualquier fase representativa por su identificador', () => {
    const ids: readonly MoonPhaseId[] = [
      'new',
      'waxing-crescent',
      'first-quarter',
      'waxing-gibbous',
      'full',
      'waning-gibbous',
      'last-quarter',
      'waning-crescent',
    ]

    for (const [index, id] of ids.entries()) {
      const phase = getMoonPhaseById(id)
      expect(phase.id).toBe(id)
      expect(phase.phaseIndex).toBe(index)
      expect(phase.phaseDeg).toBe(index * 45)
    }
  })
})
