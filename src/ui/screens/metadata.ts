/** Fondo carbón de todas las pantallas, detrás de los cuadros y botones. */
export const SCREEN_BACKGROUND_CLASS = 'bg-[#2b2b2e]'

/**
 * Margen de los botones de abajo. En el iPhone, con la app instalada, el juego llega
 * al final de la pantalla: suben para que no los tape la raya del móvil ni los corten
 * las esquinas redondeadas. En los demás son los 16 px de siempre.
 */
export const BOTTOM_BAR_CLASS =
  'p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]'

/**
 * Alto reservado para la parte de abajo cuando Oak solo habla: un cuadro de 3
 * líneas (4 en pantallas estrechas) y «Toca para seguir». Si la frase es más
 * corta, el cuadro encoge y sobra hueco debajo, pero Oak no cambia de tamaño.
 * El margen de abajo va aparte: en el iPhone es mayor y las 3 líneas no cabrían.
 */
export const OAK_PANEL_CLASS =
  'flex min-h-[calc(11.5rem+max(1rem,env(safe-area-inset-bottom)+2px))] shrink-0 flex-col gap-4 p-4 pb-[max(1rem,calc(env(safe-area-inset-bottom)+2px))] max-[374px]:min-h-[calc(13.25rem+max(1rem,env(safe-area-inset-bottom)+2px))]'
