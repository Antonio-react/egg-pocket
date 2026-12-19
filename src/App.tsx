import { useState } from 'react'
import { hatchCreature } from './game/creature.ts'
import { warmEgg } from './game/egg.ts'
import { applyCareAction } from './game/needs.ts'
import type { CareAction } from './game/types.ts'
import { useNow } from './hooks/useNow.ts'
import { useSave } from './hooks/useSave.ts'
import { UnsupportedVersionError } from './storage/SaveRepository.ts'
import type { SaveRepository } from './storage/SaveRepository.ts'
import { EggScreen } from './ui/screens/EggScreen.tsx'
import { HatchIntroScreen } from './ui/screens/HatchIntroScreen.tsx'
import { HomeScreen } from './ui/screens/HomeScreen.tsx'
import { SCREEN_BACKGROUND_CLASS } from './ui/screens/metadata.ts'
import { OakFlow } from './ui/screens/OakFlow.tsx'
import { ScreenFade } from './ui/screens/ScreenFade.tsx'
import { ScreenFrame } from './ui/screens/ScreenFrame.tsx'

export interface AppProps {
  repository: SaveRepository
}

/** Abre la partida guardada y enseña la pantalla que toca. */
export function App({ repository }: AppProps) {
  const { opened, error, updateSave } = useSave(repository)
  const { now, refresh } = useNow()
  // Solo de esta sesión: tras la eclosión, Oak explica cómo cuidarla y la casa
  // sale con el cuadro de las barras abierto. Al volver al juego, directo a la casa.
  const [hatchIntroShown, setHatchIntroShown] = useState(false)
  const [justHatched, setJustHatched] = useState(false)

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
      setHatchIntroShown(true)
      setJustHatched(true)
    }
  }

  function handleCareAction(action: CareAction) {
    if (creature && !creature.egg) {
      const needs = applyCareAction(creature.needs, action, refresh())
      updateSave({ ...save, creature: { ...creature, needs } })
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
        <ScreenFade
          screenKey={
            creature?.egg ? 'egg' : hatchIntroShown ? 'hatchIntro' : 'home'
          }
        >
          {creature?.egg ? (
            <EggScreen
              species={creature.speciesId}
              egg={creature.egg}
              now={now}
              onWarm={handleWarm}
              onHatch={handleHatch}
            />
          ) : creature && hatchIntroShown ? (
            <HatchIntroScreen
              playerName={save.playerName ?? ''}
              species={creature.speciesId}
              onComplete={() => setHatchIntroShown(false)}
            />
          ) : creature ? (
            <HomeScreen
              creature={creature}
              now={now}
              justHatched={justHatched}
              onCareAction={handleCareAction}
              refreshNow={refresh}
            />
          ) : null}
        </ScreenFade>
      </OakFlow>
    </ScreenFrame>
  )
}
