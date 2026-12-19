import type { ReactNode } from 'react'
import { DialogueBox } from './DialogueBox.tsx'

export interface DialogueSlotProps {
  /** Todas las frases que pueden salir en este hueco. */
  reserve: readonly string[]
  /** El cuadro que se ve ahora (o nada). */
  children?: ReactNode
  /**
   * Dónde se pega el cuadro cuando su frase es más corta que la más larga.
   * `top` (por defecto): debajo del dibujo, y el hueco que sobra queda entre el
   * cuadro y lo de abajo. `bottom`: junto a lo de abajo, y el hueco queda encima.
   */
  align?: 'top' | 'bottom'
}

/**
 * Hueco para un cuadro de texto que mide lo que la frase más larga de `reserve`
 * en el ancho de esa pantalla. Así lo de alrededor no se mueve al cambiar de frase,
 * y el cuadro no deja líneas vacías: mide lo justo de su frase.
 */
export function DialogueSlot({
  reserve,
  children,
  align = 'top',
}: DialogueSlotProps) {
  return (
    <div className="grid">
      {reserve.map((text, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="invisible col-start-1 row-start-1"
        >
          {/* Con flecha, que deja menos sitio al texto: así se reserva el caso más alto. */}
          <DialogueBox className="min-h-0!" showIndicator>
            {text}
          </DialogueBox>
        </div>
      ))}
      <div
        className={`col-start-1 row-start-1 flex flex-col ${
          align === 'top' ? 'justify-start' : 'justify-end'
        }`}
      >
        {children}
      </div>
    </div>
  )
}
