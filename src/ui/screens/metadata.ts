/** Fondo carbón de todas las pantallas, detrás de los cuadros y botones. */
export const SCREEN_BACKGROUND_CLASS = 'bg-[#2b2b2e]'

/**
 * Alto reservado para la parte de abajo cuando Oak solo habla: un cuadro de 3
 * líneas (4 en pantallas estrechas) y «Toca para seguir». Si la frase es más
 * corta, el cuadro encoge y sobra hueco debajo, pero Oak no cambia de tamaño.
 */
export const OAK_PANEL_CLASS =
  'flex min-h-[12.5rem] shrink-0 flex-col gap-4 p-4 max-[374px]:min-h-[14.25rem]'

/** Cuadro de texto con el mismo alto fijo, para que el botón de debajo no se mueva. */
export const OAK_DIALOGUE_CLASS = 'min-h-[7.25rem]! max-[374px]:min-h-[9rem]!'
