import type { CreaturePose, Mood, Stage } from '../../game/types.ts'

export const POSE_ANIMATION_CLASS: Readonly<Record<CreaturePose, string>> = {
  happy: 'animate-creature-bounce',
  normal: 'animate-creature-breathe',
  sad: 'animate-creature-droop',
  dirty: 'animate-creature-shiver',
  'sad-dirty': 'animate-creature-droop',
  sleeping: 'animate-creature-sleep',
  'sleeping-dirty': 'animate-creature-sleep',
  peeking: 'animate-creature-breathe',
  'peeking-dirty': 'animate-creature-breathe',
}

export const POSE_LABEL_ES: Readonly<Record<CreaturePose, string>> = {
  happy: 'contento',
  normal: 'tranquilo',
  sad: 'triste',
  dirty: 'sucio',
  'sad-dirty': 'triste y sucio',
  sleeping: 'dormido',
  'sleeping-dirty': 'dormido y sucio',
  peeking: 'dormido con un ojo abierto',
  'peeking-dirty': 'dormido con un ojo abierto y sucio',
}

/** Construye la etiqueta accesible en español para el ánimo compuesto de la criatura. */
export function getMoodLabelEs(mood: Mood): string {
  if (mood.sleeping) {
    const base = mood.peeking ? 'dormido con un ojo abierto' : 'dormido'
    return mood.dirty ? `${base} y sucio` : base
  }

  if (mood.dirty) {
    return mood.base === 'sad' ? 'triste y sucio' : 'sucio'
  }

  return POSE_LABEL_ES[mood.base]
}

/**
 * Región elíptica aproximada (en porcentajes del sprite) ocupada por la llama de la cola
 * de Charmander en cada pose, usada para aislar el brillo nocturno.
 */
export const CHARMANDER_FLAME_REGION: Readonly<
  Record<
    CreaturePose,
    {
      readonly cx: number
      readonly cy: number
      readonly rx: number
      readonly ry: number
    }
  >
> = {
  happy: { cx: 82.6, cy: 44.7, rx: 10.8, ry: 18.0 },
  normal: { cx: 82.7, cy: 46.1, rx: 9.6, ry: 16.0 },
  sad: { cx: 82.7, cy: 49.5, rx: 8.3, ry: 12.6 },
  dirty: { cx: 82.7, cy: 46.2, rx: 9.6, ry: 15.9 },
  'sad-dirty': { cx: 82.9, cy: 49.1, rx: 8.3, ry: 13.0 },
  sleeping: { cx: 46.1, cy: 85.5, rx: 13.1, ry: 10.7 },
  'sleeping-dirty': { cx: 43.6, cy: 85.5, rx: 15.4, ry: 10.7 },
  peeking: { cx: 43.1, cy: 85.5, rx: 14.8, ry: 10.7 },
  'peeking-dirty': { cx: 43.5, cy: 85.5, rx: 15.2, ry: 10.7 },
}

/**
 * Resuelve la fase visual disponible para una criatura.
 * En la Fase 1 solo existe el arte de la fase 1 (bebé); en la tarea 2.9 se añadirán las fases 2 y 3.
 */
export function resolveAvailableStage(_stage: Stage): Stage {
  return 1
}
