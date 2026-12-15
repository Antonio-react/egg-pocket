import type { SaveData } from '../game/types.ts'

/**
 * Carga y guarda la partida. No decide cuándo: de eso se encarga `useGame`.
 * Las dos operaciones fallan con `UnsupportedVersionError` si lo guardado es de
 * una versión posterior, para no sobrescribirlo.
 */
export interface SaveRepository {
  load(): Promise<SaveData>
  save(data: SaveData): Promise<void>
}

/** La partida guardada es de una versión de la app más nueva que este código. */
export class UnsupportedVersionError extends Error {
  override name = 'UnsupportedVersionError'
}
