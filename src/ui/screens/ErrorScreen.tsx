import { useThemeColor } from '../../hooks/useThemeColor.ts'
import {
  BOTTOM_BAR_CLASS,
  SCREEN_BACKGROUND_CLASS,
  SCREEN_BACKGROUND_COLOR,
} from './metadata.ts'

export interface ErrorScreenProps {
  message: string
}

/** Aviso de que la partida no se ha podido abrir o guardar. */
export function ErrorScreen({ message }: ErrorScreenProps) {
  useThemeColor(SCREEN_BACKGROUND_COLOR)

  return (
    <main
      className={`font-pixel-body mx-auto grid h-full w-full max-w-md place-items-center text-center text-[24px] text-[#fcf8e8] ${BOTTOM_BAR_CLASS} px-6 ${SCREEN_BACKGROUND_CLASS}`}
    >
      <p role="alert">{message}</p>
    </main>
  )
}
