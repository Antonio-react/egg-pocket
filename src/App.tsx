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
import {
  getBrowserStorage,
  StorageBlockedError,
} from './storage/browserStorage.ts'
import { UnsupportedVersionError } from './storage/SaveRepository.ts'
import type { SaveRepository } from './storage/SaveRepository.ts'
import { syncPreloadedAssets } from './sw/register.ts'
import { getPreloadedUrls } from './ui/creatures/assets.ts'
import { preloadGameAssets } from './ui/preload.ts'
import { EggScreen } from './ui/screens/EggScreen.tsx'
import { ErrorScreen } from './ui/screens/ErrorScreen.tsx'
import { HatchIntroScreen } from './ui/screens/HatchIntroScreen.tsx'
import { HomeScreen } from './ui/screens/HomeScreen.tsx'
import { IntroScreen } from './ui/screens/IntroScreen.tsx'
import { OakFlow } from './ui/screens/OakFlow.tsx'
import { ScreenFade } from './ui/screens/ScreenFade.tsx'
import { ScreenFrame } from './ui/screens/ScreenFrame.tsx'
import { UpdateScreen } from './ui/screens/UpdateScreen.tsx'

export interface AppProps {
  repository: SaveRepository
  versionStore?: AppVersionStore
  appVersion?: string
  /** Entra directo en el juego. Solo para las pruebas. */
  skipIntro?: boolean
}

function getDefaultVersionStore(): AppVersionStore {
  return createLocalVersionStore(getBrowserStorage())
}

function getErrorMessage(error: unknown): string {
  if (error instanceof UnsupportedVersionError) {
    return 'Hay una versión nueva del juego. Recarga la página para seguir por donde ibas.'
  }
  if (error instanceof StorageBlockedError) {
    return 'El navegador no deja guardar la partida. Permite las cookies y los datos de esta página en sus ajustes y recárgala.'
  }
  return 'No se ha podido abrir o guardar la partida. Recarga la página para volver a intentarlo.'
}

/** Abre la partida guardada y enseña la pantalla que toca. */
export function App({
  repository,
  versionStore,
  appVersion = APP_VERSION,
  skipIntro = false,
}: AppProps) {
  const { opened, error, now, refreshNow, dispatch } = useGame(repository)
  const [fallbackVersionStore] = useState(getDefaultVersionStore)
  const store = versionStore ?? fallbackVersionStore
  // Solo de esta apertura: leemos la versión vista una vez antes de actualizarla.
  const [initialSeenVersion] = useState(() => store.getSeenVersion())
  // Se decide una sola vez, con la partida tal como estaba al abrir: si se mirara
  // la de ahora, al poner el nombre en una partida nueva saldría a mitad de Oak.
  const [showUpdate, setShowUpdate] = useState<boolean | null>(null)
  if (opened !== null && showUpdate === null) {
    setShowUpdate(
      shouldShowUpdateScreen(
        initialSeenVersion,
        appVersion,
        hasSavedProgress(opened.save),
      ),
    )
  }
  // Al abrir: la intro (siempre), la actualización (si la hay), Oak y el juego.
  const [introShown, setIntroShown] = useState(!skipIntro)
  // Solo de esta sesión: tras la eclosión, Oak explica cómo cuidarla y la casa
  // sale con el cuadro de las barras abierto. Al volver al juego, directo a la casa.
  const [hatchIntroShown, setHatchIntroShown] = useState(false)
  const [justHatched, setJustHatched] = useState(false)

  // Al pasar la intro, guardamos la versión actual: si se cierra antes, el aviso de la
  // actualización sale la próxima vez; si se cierra a mitad del aviso, no se repite.
  // Solo entonces, no en cada acción: una pestaña vieja pisaría la versión nueva.
  const isOpen = opened !== null
  useEffect(() => {
    if (isOpen && !introShown && initialSeenVersion !== appVersion) {
      store.setSeenVersion(appVersion)
    }
  }, [isOpen, introShown, initialSeenVersion, store, appVersion])

  // Al abrir, al elegir huevo y al nacer: se adelantan las imágenes que vienen.
  const loadedCreature = opened?.save.creature ?? null
  const speciesId = loadedCreature?.speciesId
  const stage = loadedCreature?.stage
  const isEgg = Boolean(loadedCreature?.egg)
  const preloadNext = useEffectEvent(() => {
    preloadGameAssets(loadedCreature)
    syncPreloadedAssets(getPreloadedUrls())
  })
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
      <ScreenFrame>
        <ErrorScreen message={getErrorMessage(error)} />
      </ScreenFrame>
    )
  }

  if (opened === null) {
    return <main className="fixed inset-0 bg-[#1d1b47]" aria-busy="true" />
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
      <ScreenFade
        screenKey={introShown ? 'intro' : showUpdate ? 'update' : 'game'}
      >
        {introShown ? (
          <IntroScreen onComplete={() => setIntroShown(false)} />
        ) : showUpdate ? (
          <UpdateScreen onComplete={() => setShowUpdate(false)} />
        ) : (
          <OakFlow save={save} now={openedAt} onAction={dispatch}>
            <ScreenFade
              screenKey={
                creature?.egg ? 'egg' : hatchIntroShown ? 'hatchIntro' : 'home'
              }
            >
              {creature?.egg ? (
                <EggScreen
                  // Otro huevo (elegido en otra pestaña) empieza de cero, sin la eclosión del anterior.
                  key={creature.id}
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
