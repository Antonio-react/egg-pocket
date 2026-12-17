import { useSave } from './hooks/useSave.ts'
import { UnsupportedVersionError } from './storage/SaveRepository.ts'
import type { SaveRepository } from './storage/SaveRepository.ts'
import { EggWaitScreen } from './ui/screens/EggWaitScreen.tsx'
import { SCREEN_BACKGROUND_CLASS } from './ui/screens/metadata.ts'
import { OakFlow } from './ui/screens/OakFlow.tsx'
import { ScreenFrame } from './ui/screens/ScreenFrame.tsx'

export interface AppProps {
  repository: SaveRepository
}

/** Abre la partida guardada y enseña la pantalla que toca. */
export function App({ repository }: AppProps) {
  const { opened, error, updateSave } = useSave(repository)

  if (error !== null) {
    return (
      <main
        className={`font-pixel-body grid min-h-dvh place-items-center p-6 text-center text-[24px] text-[#fcf8e8] ${SCREEN_BACKGROUND_CLASS}`}
      >
        <p role="alert">
          {error instanceof UnsupportedVersionError
            ? 'Hay una versión nueva del juego. Recarga la página para seguir por donde ibas.'
            : 'No se ha podido abrir o guardar la partida. Recarga la página para volver a intentarlo.'}
        </p>
      </main>
    )
  }

  if (opened === null) {
    return (
      <main
        className={`min-h-dvh ${SCREEN_BACKGROUND_CLASS}`}
        aria-busy="true"
      />
    )
  }

  const { save, openedAt } = opened

  return (
    <ScreenFrame>
      <OakFlow save={save} now={openedAt} onSave={updateSave}>
        {save.creature !== null && (
          <EggWaitScreen species={save.creature.speciesId} now={openedAt} />
        )}
      </OakFlow>
    </ScreenFrame>
  )
}
