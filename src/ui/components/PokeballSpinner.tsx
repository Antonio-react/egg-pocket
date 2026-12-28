export interface PokeballSpinnerProps {
  /** Si es `false`, la Poké Ball queda quieta y en vertical. */
  spinning?: boolean
  className?: string
}

/**
 * Poké Ball pixel art en SVG que gira a saltos.
 * Pieza reutilizable para pantallas de carga o actualización.
 */
export function PokeballSpinner({
  spinning = true,
  className = 'h-20 w-20',
}: PokeballSpinnerProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={`${spinning ? 'animate-pokeball-spin' : ''} ${className}`.trim()}
    >
      {/* Contorno exterior */}
      <rect x="5" y="0" width="6" height="1" fill="#14122b" />
      <rect x="3" y="1" width="2" height="1" fill="#14122b" />
      <rect x="11" y="1" width="2" height="1" fill="#14122b" />
      <rect x="2" y="2" width="1" height="1" fill="#14122b" />
      <rect x="13" y="2" width="1" height="1" fill="#14122b" />
      <rect x="1" y="3" width="1" height="2" fill="#14122b" />
      <rect x="14" y="3" width="1" height="2" fill="#14122b" />
      <rect x="0" y="5" width="1" height="6" fill="#14122b" />
      <rect x="15" y="5" width="1" height="6" fill="#14122b" />
      <rect x="1" y="11" width="1" height="2" fill="#14122b" />
      <rect x="14" y="11" width="1" height="2" fill="#14122b" />
      <rect x="2" y="13" width="1" height="1" fill="#14122b" />
      <rect x="13" y="13" width="1" height="1" fill="#14122b" />
      <rect x="3" y="14" width="2" height="1" fill="#14122b" />
      <rect x="11" y="14" width="2" height="1" fill="#14122b" />
      <rect x="5" y="15" width="6" height="1" fill="#14122b" />

      {/* Mitad superior roja */}
      <rect x="5" y="1" width="6" height="1" fill="#e53935" />
      <rect x="3" y="2" width="10" height="1" fill="#e53935" />
      <rect x="2" y="3" width="12" height="2" fill="#e53935" />
      <rect x="1" y="5" width="14" height="2" fill="#e53935" />

      {/* Brillo superior izquierdo */}
      <rect x="4" y="2" width="4" height="1" fill="#ff7961" />
      <rect x="3" y="3" width="2" height="1" fill="#ff7961" />

      {/* Sombra inferior derecha de la parte roja */}
      <rect x="12" y="3" width="2" height="1" fill="#b71c1c" />
      <rect x="12" y="4" width="2" height="1" fill="#b71c1c" />
      <rect x="13" y="5" width="2" height="2" fill="#b71c1c" />

      {/* Mitad inferior crema */}
      <rect x="1" y="9" width="14" height="2" fill="#fbf7e9" />
      <rect x="2" y="11" width="12" height="2" fill="#fbf7e9" />
      <rect x="3" y="13" width="10" height="1" fill="#fbf7e9" />
      <rect x="5" y="14" width="6" height="1" fill="#fbf7e9" />

      {/* Sombra inferior derecha lavanda */}
      <rect x="12" y="9" width="3" height="2" fill="#c7c4d8" />
      <rect x="11" y="11" width="3" height="2" fill="#c7c4d8" />
      <rect x="9" y="13" width="4" height="1" fill="#c7c4d8" />
      <rect x="7" y="14" width="4" height="1" fill="#c7c4d8" />

      {/* Banda central y aro del botón */}
      <rect x="1" y="7" width="14" height="2" fill="#14122b" />
      <rect x="6" y="5" width="4" height="1" fill="#14122b" />
      <rect x="5" y="6" width="6" height="4" fill="#14122b" />
      <rect x="6" y="10" width="4" height="1" fill="#14122b" />

      {/* Centro del botón (forma redondeada en píxel) */}
      <rect x="7" y="6" width="2" height="4" fill="#fbf7e9" />
      <rect x="6" y="7" width="4" height="2" fill="#fbf7e9" />
    </svg>
  )
}
