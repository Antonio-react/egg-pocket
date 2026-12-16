/** Longitud mínima y máxima del nombre del jugador, contando los espacios. */
export const PLAYER_NAME_MIN_LENGTH = 3
export const PLAYER_NAME_MAX_LENGTH = 12

/** Limpia el nombre: une las tildes y quita los espacios de más. */
export function normalizePlayerName(name: string): string {
  return name.normalize('NFC').trim().replace(/\s+/g, ' ')
}

/** Indica si el nombre, ya limpio, tiene un largo válido y solo letras y espacios. */
export function isValidPlayerName(name: string): boolean {
  const cleanName = normalizePlayerName(name)

  return (
    cleanName.length >= PLAYER_NAME_MIN_LENGTH &&
    cleanName.length <= PLAYER_NAME_MAX_LENGTH &&
    /^[\p{L} ]+$/u.test(cleanName)
  )
}
