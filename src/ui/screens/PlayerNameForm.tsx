import { isValidPlayerName } from '../../game/playerName.ts'
import { ActionButton } from '../components/index.ts'
import { focusWithoutScroll } from './focusWithoutScroll.ts'

export interface PlayerNameFormProps {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
}

/** Campo para escribir el nombre del jugador, con el botón «Aceptar». */
export function PlayerNameForm({
  value,
  onChange,
  onSubmit,
}: PlayerNameFormProps) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        // Por si algún teclado del móvil envía el formulario con el botón desactivado.
        if (isValidPlayerName(value)) {
          onSubmit()
        }
      }}
      className="relative z-10 flex flex-col gap-2"
    >
      <div className="grid grid-cols-[1fr_auto] gap-2.5">
        <input
          type="text"
          aria-label="Tu nombre"
          autoComplete="off"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onTouchEnd={focusWithoutScroll}
          className="font-pixel-body min-h-12 w-full min-w-0 rounded-md border-4 border-[#66666d] bg-[#fbf7e9] px-4 text-[24px] text-[#23263b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
        />
        <ActionButton
          type="submit"
          label="Aceptar"
          disabled={!isValidPlayerName(value)}
        />
      </div>
      <p className="font-pixel-body text-center text-[20px] leading-none text-[#c9cbe0]">
        De 3 a 12 letras
      </p>
    </form>
  )
}
