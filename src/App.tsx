import { useEffect, useEffectEvent, useState } from 'react'
import type { CareAction } from './game/types.ts'
import { useGame } from './hooks/useGame.ts'
import {
  APP_VERSION,
  createLocalVersionStore,
  hasSavedProgress,
  shouldShowUpdateScreen,
} from './storage/appVersion.ts'
import type { AppVersionStore } from './storage/appVersion.ts'
import { UnsupportedVersionError } from './storage/SaveRepository.ts'
import type { SaveRepository } from './storage/SaveRepository.ts'
import { preloadGameAssets } from './ui/preload.ts'
import { EggScreen } from './ui/screens/EggScreen.tsx'
import { HatchIntroScreen } from './ui/screens/HatchIntroScreen.tsx'
import { HomeScreen } from './ui/screens/HomeScreen.tsx'
import { SCREEN_BACKGROUND_CLASS } from './ui/screens/metadata.ts'
import { OakFlow } from './ui/screens/OakFlow.tsx'
import { ScreenFade } from './ui/screens/ScreenFade.tsx'
import { ScreenFrame } from './ui/screens/ScreenFrame.tsx'
import { UpdateScreen } from './ui/screens/UpdateScreen.tsx'

export interface AppProps {
  repository: SaveRepository
  versionStore?: AppVersionStore
  appVersion?: string
}

function getDefaultVersionStore(): AppVersionStore {
  if (typeof window === 'undefined' || !('localStorage' in window)) {
    return { getSeenVersion: () => null, setSeenVersion: () => {} }
  }
  return createLocalVersionStore(window.localStorage)
}

/** Abre la partida guardada y enseña la pantalla que toca. */
export function App({
  repository,
  versionStore,
  appVersion = APP_VERSION,
}: AppProps) {
  const { opened, error, now, refreshNow, dispatch } = useGame(repository)
  const [fallbackVersionStore] = useState(getDefaultVersionStore)
  const store = versionStore ?? fallbackVersionStore
  // Solo de esta apertura: decide una vez si toca enseñar el aviso de actualización.
  const [updateState, setUpdateState] = useState<
    'pending' | 'showing' | 'done'
  >('pending')
  // Solo de esta sesión: tras la eclosión, Oak explica cómo cuidarla y la casa
  // sale con el cuadro de las barras abierto. Al volver al juego, directo a la casa.
  const [hatchIntroShown, setHatchIntroShown] = useState(false)
  const [justHatched, setJustHatched] = useState(false)

  // Al cargar la partida, decidimos si esta versión es nueva para el jugador.
  useEffect(() => {
    if (opened === null || updateState !== 'pending') return
    const seen = store.getSeenVersion()
    if (
      shouldShowUpdateScreen(seen, appVersion, hasSavedProgress(opened.save))
    ) {
      setUpdateState('showing')
      return
    }
    if (seen !== appVersion) {
      store.setSeenVersion(appVersion)
    }
    setUpdateState('done')
  }, [opened, updateState, store, appVersion])

  // Se marca como vista al mostrarse, aparte de la detección, para que StrictMode
  // no la oculte en el segundo pase del efecto y no se repita si se cierra a medias.
  useEffect(() => {
    if (updateState === 'showing') {
      store.setSeenVersion(appVersion)
    }
  }, [updateState, store, appVersion])

  // Al abrir, al elegir huevo y al nacer: se adelantan las imágenes que vienen.
  const isOpen = opened !== null
  const loadedCreature = opened?.save.creature ?? null
  const speciesId = loadedCreature?.speciesId
  const stage = loadedCreature?.stage
  const isEgg = Boolean(loadedCreature?.egg)
  const preloadNext = useEffectEvent(() => preloadGameAssets(loadedCreature))
  useEffect(() => {
    if (!isOpen) return
    // Se espera a que el navegador esté libre para no retrasar lo que ya se ve.
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(() => preloadNext(), {
        timeout: 1000,
      })
      return () => window.cancelIdleCallback(id)
    }
    // Safari no tiene requestIdleCallback.
    const id = window.setTimeout(() => preloadNext(), 300)
    return () => window.clearTimeout(id)
  }, [isOpen, speciesId, stage, isEgg])

  if (error !== null) {
    return (
      <main
        className={`font-pixel-body fixed inset-0 grid place-items-center p-6 text-center text-[24px] text-[#fcf8e8] ${SCREEN_BACKGROUND_CLASS}`}
      >
        <p role="alert">
          {error instanceof UnsupportedVersionError
            ? 'Hay una versión nueva del juego. Recarga la página para seguir por donde ibas.'
            : 'No se ha podido abrir o guardar la partida. Recarga la página para volver a intentarlo.'}
        </p>
      </main>
    )
  }

  if (opened === null || updateState === 'pending') {
    return (
      <main
        className={`fixed inset-0 ${SCREEN_BACKGROUND_CLASS}`}
        aria-busy="true"
      />
    )
  }

  const { save, openedAt } = opened
  const { creature } = save

  function handleHatch() {
    // Las marcas solo se activan si el huevo ha eclosionado de verdad.
    if (!dispatch({ type: 'hatch' })) return
    setHatchIntroShown(true)
    setJustHatched(true)
  }

  function handleCareAction(action: CareAction) {
    dispatch({ type: 'care', action })
  }

  function handleWarm() {
    dispatch({ type: 'warm' })
  }

  return (
    <ScreenFrame>
      <ScreenFade screenKey={updateState === 'showing' ? 'update' : 'game'}>
        {updateState === 'showing' ? (
          <UpdateScreen onComplete={() => setUpdateState('done')} />
        ) : (
          <OakFlow save={save} now={openedAt} onAction={dispatch}>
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
                  refreshNow={refreshNow}
                />
              ) : null}
            </ScreenFade>
          </OakFlow>
        )}
      </ScreenFade>
    </ScreenFrame>
  )
}
