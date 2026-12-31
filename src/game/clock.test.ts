import { describe, expect, it } from 'vitest'
import { fixFutureTimes } from './clock.ts'
import { createCreature, hatchCreature } from './creature.ts'
import { getTimeUntilHatchMs, HATCH_DURATION_MS, warmEgg } from './egg.ts'
import { ENERGY_RECHARGE_MS, getCurrentEnergy } from './energy.ts'
import {
  getCurrentNeeds,
  getPetCooldownRemainingMs,
  PET_COOLDOWN_MS,
} from './needs.ts'
import type { Creature, SaveData, Timestamp } from './types.ts'

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const NOW = new Date(2026, 5, 15, 12).getTime()

/** La hora que marcaba el móvil cuando estaba adelantado. */
const AHEAD = NOW + 26 * HOUR

function saveWith(creature: Creature | null, lastVisitAt: Timestamp): SaveData {
  return { version: 1, playerName: 'Ana', lastVisitAt, creature }
}

/** Criatura con las barras a 50, 2 de energía y recién mimada en `time`. */
function bornAt(time: Timestamp): Creature {
  const born = hatchCreature(
    createCreature('c1', 'squirtle', time - HATCH_DURATION_MS),
    time,
  )
  return {
    ...born,
    needs: {
      ...born.needs,
      satiety: 50,
      hygiene: 50,
      happiness: 50,
      lastPettedAt: time,
    },
    energy: { current: 2, updatedAt: time },
  }
}

function getCreature(save: SaveData): Creature {
  if (save.creature === null) throw new Error('No hay criatura')
  return save.creature
}

describe('fixFutureTimes, con la hora adelantada y luego corregida', () => {
  it('mimar vuelve a esperar 30 minutos como mucho', () => {
    const { needs } = getCreature(
      fixFutureTimes(saveWith(bornAt(AHEAD), AHEAD), NOW),
    )

    expect(getPetCooldownRemainingMs(needs, NOW)).toBe(PET_COOLDOWN_MS)
    // Y la espera avanza: no se queda parada en 30.
    expect(getPetCooldownRemainingMs(needs, NOW + 10 * MINUTE)).toBe(
      20 * MINUTE,
    )
    expect(getPetCooldownRemainingMs(needs, NOW + PET_COOLDOWN_MS)).toBe(0)
  })

  it('las barras siguen con lo que tenían y vuelven a bajar', () => {
    const { needs } = getCreature(
      fixFutureTimes(saveWith(bornAt(AHEAD), AHEAD), NOW),
    )

    expect(getCurrentNeeds(needs, NOW)).toEqual({
      satiety: 50,
      hygiene: 50,
      happiness: 50,
    })
    expect(getCurrentNeeds(needs, NOW + 2 * HOUR)).toEqual({
      satiety: 38,
      hygiene: 42,
      happiness: 44,
    })
  })

  it('la energía vuelve a recargarse', () => {
    const { energy } = getCreature(
      fixFutureTimes(saveWith(bornAt(AHEAD), AHEAD), NOW),
    )

    expect(getCurrentEnergy(energy, NOW)).toBe(2)
    expect(getCurrentEnergy(energy, NOW + ENERGY_RECHARGE_MS)).toBe(3)
  })

  it('el huevo tarda 60 minutos como mucho, y la cuenta baja', () => {
    const egg = createCreature('c1', 'squirtle', AHEAD)
    const fixed = getCreature(fixFutureTimes(saveWith(egg, AHEAD), NOW)).egg
    if (fixed === null) throw new Error('Ya no es un huevo')

    expect(getTimeUntilHatchMs(fixed, NOW)).toBe(HATCH_DURATION_MS)
    expect(getTimeUntilHatchMs(fixed, NOW + 20 * MINUTE)).toBe(40 * MINUTE)
    expect(getTimeUntilHatchMs(fixed, NOW + HATCH_DURATION_MS)).toBe(0)
  })

  it('el huevo con el fuego encendido tampoco pasa de 60 minutos', () => {
    const cold = createCreature('c1', 'squirtle', AHEAD)
    if (cold.egg === null) throw new Error('No es un huevo')
    const egg = { ...cold, egg: warmEgg(cold.egg, AHEAD) }
    const fixed = getCreature(fixFutureTimes(saveWith(egg, AHEAD), NOW)).egg
    if (fixed === null) throw new Error('Ya no es un huevo')

    expect(getTimeUntilHatchMs(fixed, NOW)).toBe(HATCH_DURATION_MS)
    // En 10 minutos de fuego baja 15, como siempre.
    expect(getTimeUntilHatchMs(fixed, NOW + 10 * MINUTE)).toBe(45 * MINUTE)
  })

  it('el huevo nunca pierde lo que llevaba si se adelantó menos de una hora', () => {
    // Creado con el móvil 20 minutos adelantado, 40 minutos antes de corregirlo.
    const egg = createCreature('c1', 'squirtle', NOW - 20 * MINUTE)
    const save = saveWith(egg, NOW - 20 * MINUTE)

    expect(fixFutureTimes(save, NOW)).toBe(save)
  })

  it('la última visita pasa a ser ahora, para que Oak vuelva a saludar', () => {
    expect(fixFutureTimes(saveWith(null, AHEAD), NOW).lastVisitAt).toBe(NOW)
  })

  it('no cambia nada más de la partida', () => {
    const creature = { ...bornAt(AHEAD), level: 12, xp: 40, nickname: 'Tuga' }
    const fixed = fixFutureTimes(saveWith(creature, AHEAD), NOW)

    expect(fixed).toEqual({
      ...saveWith(creature, NOW),
      creature: {
        ...creature,
        needs: {
          ...creature.needs,
          satietyUpdatedAt: NOW,
          hygieneUpdatedAt: NOW,
          happinessUpdatedAt: NOW,
          lastPettedAt: NOW,
        },
        energy: { current: 2, updatedAt: NOW },
      },
    })
  })

  it('corregir dos veces es lo mismo que una', () => {
    const once = fixFutureTimes(saveWith(bornAt(AHEAD), AHEAD), NOW)

    expect(fixFutureTimes(once, NOW)).toBe(once)
  })

  it('solo corrige la hora que está mal', () => {
    const born = bornAt(NOW - HOUR)
    const creature = { ...born, needs: { ...born.needs, lastPettedAt: AHEAD } }
    const { needs } = getCreature(
      fixFutureTimes(saveWith(creature, NOW - HOUR), NOW),
    )

    expect(needs).toEqual({ ...born.needs, lastPettedAt: NOW })
  })
})

describe('fixFutureTimes, con la hora bien', () => {
  it.each<[string, SaveData]>([
    [
      'una partida nueva',
      { version: 1, playerName: null, lastVisitAt: null, creature: null },
    ],
    [
      'un huevo recién elegido',
      saveWith(createCreature('c1', 'squirtle', NOW), NOW),
    ],
    ['una criatura recién cuidada', saveWith(bornAt(NOW), NOW)],
    [
      'una criatura de hace días',
      saveWith(bornAt(NOW - 72 * HOUR), NOW - HOUR),
    ],
  ])('no toca %s', (_case, save) => {
    // La misma partida, no una copia: así no se guarda sin necesidad.
    expect(fixFutureTimes(save, NOW)).toBe(save)
  })

  it('no toca un huevo con el fuego encendido', () => {
    const cold = createCreature('c1', 'squirtle', NOW)
    if (cold.egg === null) throw new Error('No es un huevo')
    const save = saveWith({ ...cold, egg: warmEgg(cold.egg, NOW) }, NOW)

    expect(fixFutureTimes(save, NOW)).toBe(save)
  })
})
