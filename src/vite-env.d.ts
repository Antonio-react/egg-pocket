/// <reference types="vite/client" />

/** Hash de la versión del juego calculado en `vite.config.ts`. */
declare const __APP_VERSION__: string

/** Versión de la copia guardada: la del juego y un resumen de `index.html`. */
declare const __SW_SHELL_VERSION__: string

/** Rutas del shell básico que el service worker precachea en `install`. */
declare const __SW_SHELL_URLS__: readonly string[]

/** Rutas `/assets/*` vigentes del build actual (excluye dev y galería). */
declare const __SW_VALID_ASSET_URLS__: readonly string[]
