import type { SaveData } from '../game/types.ts'

/** Versión actual del juego calculada automáticamente en el build. */
export const APP_VERSION: string = __APP_VERSION__

/** Clave aparte de la partida para recordar la última versión vista. */
export const VERSION_KEY = 'egg-pocket:version'

/** Almacén mínimo de la versión vista, pensado para reutilizarse con el SW (#48). */
export interface AppVersionStore {
  getSeenVersion(): string | null
  setSeenVersion(version: string): void
}

/** Indica si ya existe una partida iniciada (para jugadores previos a #119). */
export function hasSavedProgress(save: SaveData): boolean {
  return (
    save.playerName !== null ||
    save.creature !== null ||
    save.lastVisitAt !== null
  )
}

/**
 * Decide si toca enseñar la pantalla de actualización al abrir el juego:
 * - Primera instalación (sin versión vista ni progreso): no.
 * - Jugador anterior a #119 (sin versión vista, con progreso): sí, una vez.
 * - Versión vista distinta a la actual: sí, una vez.
 * - Misma versión: no.
 */
export function shouldShowUpdateScreen(
  seenVersion: string | null,
  currentVersion: string,
  hasProgress: boolean,
): boolean {
  if (seenVersion === null) {
    return hasProgress
  }

  return seenVersion !== currentVersion
}

/** Guarda y lee la última versión vista usando solo `getItem` y `setItem`. */
export function createLocalVersionStore(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  key = VERSION_KEY,
): AppVersionStore {
  return {
    getSeenVersion() {
      try {
        const value = storage.getItem(key)
        return value !== null && value.length > 0 ? value : null
      } catch {
        return null
      }
    },

    setSeenVersion(version) {
      try {
        storage.setItem(key, version)
      } catch {
        // Si el navegador bloquea el almacenamiento, no se rompe el arranque.
      }
    },
  }
}
