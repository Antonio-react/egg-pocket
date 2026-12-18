import { hatchCreature } from './game/creature.ts'
import { warmEgg } from './game/egg.ts'
import { useNow } from './hooks/useNow.ts'
import { useSave } from './hooks/useSave.ts'
import { UnsupportedVersionError } from './storage/SaveRepository.ts'
import type { SaveRepository } from './storage/SaveRepository.ts'
import { EggScreen } from './ui/screens/EggScreen.tsx'
import { SCREEN_BACKGROUND_CLASS } from './ui/screens/metadata.ts'
import { OakFlow } from './ui/screens/OakFlow.tsx'
import { ScreenFrame } from './ui/screens/ScreenFrame.tsx'

export interface AppProps {
  repository: SaveRepository
}

/** Abre la partida guardada y enseña la pantalla que toca. */
export function App({ repository }: AppProps) {
  const { opened, error, updateSave } = useSave(repository)
  const { now, refresh } = useNow()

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
  const { creature } = save

  function handleHatch() {
    if (creature?.egg) {
      updateSave({ ...save, creature: hatchCreature(creature, refresh()) })
    }
  }

  function handleWarm() {
    if (creature?.egg) {
      const egg = warmEgg(creature.egg, refresh())
      updateSave({ ...save, creature: { ...creature, egg } })
    }
  }

  return (
    <ScreenFrame>
      <OakFlow save={save} now={openedAt} onSave={updateSave}>
        {creature?.egg && (
          <EggScreen
            species={creature.speciesId}
            egg={creature.egg}
            now={now}
            onWarm={handleWarm}
            onHatch={handleHatch}
          />
        )}
      </OakFlow>
    </ScreenFrame>
  )
}
