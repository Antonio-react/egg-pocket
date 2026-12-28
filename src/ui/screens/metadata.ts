/** Fondo carbón de todas las pantallas, detrás de los cuadros y botones. */
export const SCREEN_BACKGROUND_CLASS = 'bg-[#2b2b2e]'

/** El mismo color, para la franja de la hora (`useThemeColor`). */
export const SCREEN_BACKGROUND_COLOR = '#2b2b2e'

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
 */
export const OAK_PANEL_CLASS =
  'flex min-h-[12.5rem] shrink-0 flex-col gap-4 p-4 pb-[max(1rem,calc(env(safe-area-inset-bottom)+2px))] max-[374px]:min-h-[14.25rem]'

/**
 * Alto reservado en la bienvenida: el de `OAK_PANEL_CLASS`, pero sumando aparte el
 * margen de abajo. En el iPhone es mayor, 3 líneas no cabían y Oak subía.
 */
export const WELCOME_PANEL_HEIGHT_CLASS =
  'min-h-[calc(11.5rem+max(1rem,env(safe-area-inset-bottom)+2px))]! max-[374px]:min-h-[calc(13.25rem+max(1rem,env(safe-area-inset-bottom)+2px))]!'

/**
 * Hueco de la pregunta del nombre: mide lo mismo que las otras dos frases, y lo que le
 * falta al campo sube por encima del suelo. Así Oak no se mueve. Con el teclado
 * abierto (la pantalla deja de ser alargada) no se reserva nada: Oak encoge.
 */
export const NAME_PANEL_SLOT_CLASS =
  'relative flex shrink-0 flex-col justify-end [@container(max-aspect-ratio:5/7)]:h-[calc(11.5rem+max(1rem,env(safe-area-inset-bottom)+2px))] max-[374px]:[@container(max-aspect-ratio:5/7)]:h-[calc(13.25rem+max(1rem,env(safe-area-inset-bottom)+2px))]'

/**
 * Con el teclado abierto, la raya del iPhone queda debajo de él: bastan los 16 px de
 * siempre y Oak gana ese sitio. En los demás móviles ya son 16.
 */
export const NAME_PANEL_KEYBOARD_CLASS =
  '[@container(min-aspect-ratio:5/7)]:pb-4!'
