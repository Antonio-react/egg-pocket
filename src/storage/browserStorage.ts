type BrowserStorage = Pick<Storage, 'getItem' | 'setItem'>

/** El navegador tiene bloqueados los datos de la página: no se puede jugar. */
export class StorageBlockedError extends Error {
  override name = 'StorageBlockedError'
}

function fail(): never {
  throw new StorageBlockedError()
}

/**
 * El `localStorage` del navegador. Si está bloqueado, solo mirarlo da error y el
 * juego no llegaba ni a pintarse: entonces devuelve uno que falla al usarlo, y así
 * el fallo llega a la pantalla de error como cualquier otro.
 */
export function getBrowserStorage(): BrowserStorage {
  const blocked: BrowserStorage = { getItem: fail, setItem: fail }

  try {
    return window.localStorage ?? blocked
  } catch {
    return blocked
  }
}
