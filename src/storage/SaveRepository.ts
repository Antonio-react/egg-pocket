import type { SaveData } from '../game/types.ts'

/**
 * Carga y guarda la partida. No decide cuándo: de eso se encarga `useGame`.
 * Las dos operaciones fallan con `UnsupportedVersionError` si lo guardado es de
 * una versión posterior, para no sobrescribirlo.
 */
export interface SaveRepository {
  load(): Promise<SaveData>
  /** Falla con `StaleSaveError` si otra pestaña ha guardado desde la última carga. */
  save(data: SaveData): Promise<void>
  /**
   * Avisa cuando otra pestaña ha cambiado la partida, para volver a cargarla.
   * Devuelve la función que deja de avisar.
   */
  subscribe(onChange: () => void): () => void
}

/** La partida guardada es de una versión de la app más nueva que este código. */
export class UnsupportedVersionError extends Error {
  override name = 'UnsupportedVersionError'
}

/** Lo guardado es más nuevo que la partida abierta: guardar encima lo borraría. */
export class StaleSaveError extends Error {
  override name = 'StaleSaveError'
}
