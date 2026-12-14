import type { Mood, Stage } from '../../game/types.ts'

export const MOOD_ANIMATION_CLASS: Readonly<Record<Mood, string>> = {
  happy: 'animate-creature-bounce',
  normal: 'animate-creature-breathe',
  sad: 'animate-creature-droop',
  dirty: 'animate-creature-shiver',
  sleeping: 'animate-creature-sleep',
}

export const MOOD_LABEL_ES: Readonly<Record<Mood, string>> = {
  happy: 'contento',
  normal: 'tranquilo',
  sad: 'triste',
  dirty: 'sucio',
  sleeping: 'dormido',
}

/**
 * Resuelve la fase visual disponible para una criatura.
 * En la Fase 1 solo existe el arte de la fase 1 (bebé); las fases 2 y 3
 * se añadirán en la tarea 2.9, por lo que de momento usan el respaldo de fase 1.
 */
export function resolveAvailableStage(stage: Stage): Stage {
  if (stage === 1) {
    return 1
  }
  return 1
}
