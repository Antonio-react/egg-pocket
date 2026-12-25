import { useEffect } from 'react'

/**
 * Pone la franja de la hora del color de lo que hay justo debajo, para que parezca
 * que el paisaje llega hasta arriba. Lo usa Android: en el iPhone instalado, el
 * paisaje pasa de verdad por debajo de la hora (ver `index.html`).
 */
export function useThemeColor(color: string) {
  useEffect(() => {
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', color)
  }, [color])
}
