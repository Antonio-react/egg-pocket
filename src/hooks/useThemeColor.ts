import { useEffect } from 'react'

/** Pone el color en los dos sitios de donde lo coge cada móvil. */
export function applyThemeColor(color: string, iphoneColor = color) {
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', color)
  document.documentElement.style.setProperty(
    '--iphone-clock-color',
    iphoneColor,
  )
}

/**
 * Pone la franja de la hora del color de lo que hay justo debajo, para que parezca
 * que el paisaje llega hasta arriba. Android la pinta con `theme-color`. En el iPhone
 * instalado, el paisaje pasa de verdad por debajo de la hora, pero el móvil lo
 * difumina y lo tiñe con el fondo de la página (ver `index.css`).
 */
export function useThemeColor(color: string, iphoneColor = color) {
  useEffect(() => applyThemeColor(color, iphoneColor), [color, iphoneColor])
}
