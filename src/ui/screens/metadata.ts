/** Fondo carbón de todas las pantallas, detrás de los cuadros y botones. */
export const SCREEN_BACKGROUND_CLASS = 'bg-[#2b2b2e]'

/**
 * Margen de los botones de abajo. En el iPhone, con la app instalada, el juego llega
 * al final de la pantalla: suben para no quedar debajo de la raya del móvil.
 */
export const BOTTOM_BAR_CLASS =
  'p-4 pb-[max(1rem,calc(env(safe-area-inset-bottom)+2px))]'

/**
 * Alto reservado para la parte de abajo cuando Oak solo habla: un cuadro de 3
 * líneas (4 en pantallas estrechas) y «Toca para seguir». Si la frase es más
 * corta, el cuadro encoge y sobra hueco debajo, pero Oak no cambia de tamaño.
 */
export const OAK_PANEL_CLASS =
  'flex min-h-[12.5rem] shrink-0 flex-col gap-4 p-4 pb-[max(1rem,calc(env(safe-area-inset-bottom)+2px))] max-[374px]:min-h-[14.25rem]'
