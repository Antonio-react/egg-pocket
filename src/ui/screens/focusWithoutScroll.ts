interface FieldTouch {
  currentTarget: HTMLElement
  preventDefault: () => void
}

/**
 * Va en el `onTouchEnd` de los campos de texto. Al tocar uno, el iPhone desplaza la
 * página para enseñarlo, y el juego se veía bajar y volver a subir. No hace falta: la
 * pantalla ya se encoge sola para caber encima del teclado (`useVisibleArea`).
 */
export function focusWithoutScroll(event: FieldTouch) {
  const isIphone = CSS.supports('-webkit-touch-callout', 'none')
  // Con el campo ya activo, el toque sirve para mover el cursor.
  if (!isIphone || document.activeElement === event.currentTarget) {
    return
  }

  event.preventDefault()
  event.currentTarget.focus({ preventScroll: true })
}
