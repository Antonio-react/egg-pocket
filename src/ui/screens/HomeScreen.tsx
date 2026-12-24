import { useEffect, useEffectEvent, useState } from 'react'
import {
  calculateMood,
  getCurrentNeeds,
  getPetCooldownRemainingMs,
  hasEggshellBits,
} from '../../game/needs.ts'
import {
  isAsleep,
  isSleepTime,
  planCareStart,
  touchCreature,
} from '../../game/sleep.ts'
import { getTimeOfDay } from '../../game/timeOfDay.ts'
import type {
  CareAction,
  Creature as CreatureData,
  Timestamp,
} from '../../game/types.ts'
import { HabitatBackground } from '../backgrounds/index.ts'
import {
  CareActionBar,
  CarePromptBar,
  StatusPanel,
} from '../components/index.ts'
import {
  CLEAN_MESSAGE_SCRUB,
  CleanInteraction,
  Creature,
  EatAnimation,
  getEatStartMessage,
  PET_MESSAGE_GUIDE,
  PetInteraction,
  preloadCareAssets,
  preloadSpeciesAssets,
} from '../creatures/index.ts'
import { SCREEN_BACKGROUND_CLASS } from './metadata.ts'

export interface HomeScreenProps {
  creature: CreatureData
  now: Timestamp
  /**
   * Acaba de nacer en esta sesión: el cuadro sale abierto para enseñar las barras
   * y la criatura no se duerme aunque sea de noche. Al volver a abrir el juego, normal.
   */
  justHatched: boolean
  onCareAction: (action: CareAction) => void
  /**
   * Pone la hora al día y la devuelve. `now` se refresca cada segundo y puede ir
   * casi un segundo atrasada: al tocarla se usa la hora de verdad, para que el
   * ojo abierto dure sus 2 segundos enteros.
   */
  refreshNow?: () => Timestamp
}

/**
 * La casa: la criatura en su paisaje con la hora real, el cuadro de las barras y
 * los botones de cuidar. De noche duerme; tocarla o cuidarla la despierta.
 * La energía limita minijuegos y combates, nunca los cuidados.
 */
export function HomeScreen({
  creature,
  now,
  justHatched,
  onCareAction,
  refreshNow = Date.now,
}: HomeScreenProps) {
  // Solo de esta sesión: al volver a abrir el juego, de noche vuelve a estar dormida.
  const [awakeUntil, setAwakeUntil] = useState<Timestamp | null>(null)
  const [peekUntil, setPeekUntil] = useState<Timestamp | null>(null)
  const [activeCare, setActiveCare] = useState<CareAction | null>(null)
  // Cuidado pulsado mientras dormía: espera a que acabe de abrir el ojo.
  const [wakingFor, setWakingFor] = useState<CareAction | null>(null)
  const [careMessage, setCareMessage] = useState('')

  useEffect(() => {
    // Todas las caras (dormida, ojo abierto, sucia…) y los cuidados, listas para
    // pintarse. Se espera a que el navegador esté libre para no retrasar lo que
    // ya se ve al abrir (paisaje y criatura).
    const preload = () => {
      preloadSpeciesAssets(creature.speciesId, creature.stage)
      preloadCareAssets(creature.speciesId)
    }
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(preload, { timeout: 1000 })
      return () => window.cancelIdleCallback(id)
    }
    // Safari no tiene requestIdleCallback.
    const id = window.setTimeout(preload, 300)
    return () => window.clearTimeout(id)
  }, [creature.speciesId, creature.stage])

  const needs = getCurrentNeeds(creature.needs, now)
  const energy = creature.energy.current
  // El día que nace es una excepción: no se duerme mientras sigas en el juego.
  const sleepTime = !justHatched && isSleepTime(now, energy)
  const peeking = peekUntil !== null && now < peekUntil
  // Mientras abre un ojo sigue dormida, salvo durante una acción de cuidado activa.
  // Si se está despertando para un cuidado, al cerrar el ojo ya no vuelve a dormirse.
  const sleeping =
    activeCare === null &&
    sleepTime &&
    ((wakingFor === null && isAsleep(now, energy, awakeUntil)) || peeking)
  const timeOfDay = getTimeOfDay(now)
  const mood = calculateMood(needs, {
    isNight: sleepTime,
    awakeAtNight: !sleeping,
    peeking,
  })
  const eggshell = hasEggshellBits(creature.needs)

  function touch() {
    if (peeking || wakingFor !== null) return
    const touchedAt = refreshNow()
    const result = touchCreature({
      now: touchedAt,
      needs: getCurrentNeeds(creature.needs, touchedAt),
      energy,
      awakeUntil,
    })
    setPeekUntil(result.peekUntil)
    setAwakeUntil(result.awakeUntil)
  }

  function startCare(action: CareAction) {
    setPeekUntil(null)
    setWakingFor(null)
    setCareMessage(
      action === 'feed'
        ? getEatStartMessage(creature.nickname, creature.speciesId)
        : action === 'clean'
          ? CLEAN_MESSAGE_SCRUB
          : PET_MESSAGE_GUIDE,
    )
    setActiveCare(action)
  }

  // El temporizador solo espera a que acabe el ojo abierto en pantalla: el estado
  // del juego no depende de él.
  const onAwake = useEffectEvent((action: CareAction) => startCare(action))
  useEffect(() => {
    if (wakingFor === null || peekUntil === null) return
    const id = window.setTimeout(
      justHatched,
      () => onAwake(wakingFor),
      Math.max(0, peekUntil - Date.now()),
    )
    return () => window.clearTimeout(id)
  }, [wakingFor, peekUntil])

  function handleCareAction(action: CareAction) {
    if (activeCare !== null || wakingFor !== null) return

    const pressedAt = refreshNow()
    // Los cuidados funcionan siempre, incluso sin energía o de noche. Dormida,
    // primero abre un ojo como al tocarla y después empieza el cuidado; si estaba
    // agotada y sus necesidades están bien, volverá a dormirse al terminar.
    const plan = planCareStart({
      now: pressedAt,
      needs: getCurrentNeeds(creature.needs, pressedAt),
      energy,
      awakeUntil,
      peekUntil,
    })
    setAwakeUntil(plan.awakeUntil)

    if (plan.startAt > pressedAt) {
      setPeekUntil(plan.peekUntil)
      setWakingFor(action)
      return
    }
    startCare(action)
  }

  function handleCareComplete() {
    if (sleepTime) {
      const doneAt = refreshNow()
      const result = touchCreature({
        now: doneAt,
        needs: getCurrentNeeds(creature.needs, doneAt),
        energy,
        awakeUntil,
      })
      setAwakeUntil(result.awakeUntil)
    }
    setActiveCare(null)
  }

  const careActionNode =
    activeCare === 'feed' ? (
      <EatAnimation
        species={creature.speciesId}
        stage={creature.stage}
        name={creature.nickname}
        mood={mood}
        timeOfDay={timeOfDay}
        eggshell={eggshell}
        className="h-40 w-40"
        onMessageChange={setCareMessage}
        onApply={() => onCareAction('feed')}
        onComplete={handleCareComplete}
      />
    ) : activeCare === 'clean' ? (
      <CleanInteraction
        species={creature.speciesId}
        stage={creature.stage}
        mood={mood}
        timeOfDay={timeOfDay}
        eggshell={eggshell}
        className="h-40 w-40"
        onMessageChange={setCareMessage}
        onApply={() => onCareAction('clean')}
        onComplete={handleCareComplete}
      />
    ) : activeCare === 'pet' ? (
      <PetInteraction
        species={creature.speciesId}
        stage={creature.stage}
        name={creature.nickname}
        mood={mood}
        timeOfDay={timeOfDay}
        eggshell={eggshell}
        className="h-40 w-40"
        onMessageChange={setCareMessage}
        onApply={() => onCareAction('pet')}
        onComplete={handleCareComplete}
      />
    ) : null

  const creatureImage = (
    <Creature
      species={creature.speciesId}
      stage={creature.stage}
      mood={mood}
      timeOfDay={timeOfDay}
      eggshell={eggshell}
      className="h-40 w-40"
    />
  )

  return (
    <main
      className={`mx-auto flex h-full w-full max-w-md flex-col ${SCREEN_BACKGROUND_CLASS}`}
    >
      <HabitatBackground
        species={creature.speciesId}
        timeOfDay={timeOfDay}
        now={now}
        className="min-h-0 flex-1"
      >
        <div className="flex h-full flex-col justify-between p-3">
          <div>
            <StatusPanel
              name={creature.nickname}
              level={creature.level}
              needs={needs}
              defaultOpen={justHatched}
            />
          </div>
          <div className="flex justify-center pb-[12%]">
            {careActionNode ? (
              careActionNode
            ) : sleepTime ? (
              /* A la hora de dormir se puede tocar siempre: dormida la despierta,
                 despierta le reinicia los 5 minutos antes de volver a dormirse. */
              <button
                type="button"
                onClick={touch}
                aria-label={`${sleeping ? 'Despertar' : 'Tocar'} a ${creature.nickname}`}
                className="cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
              >
                {creatureImage}
              </button>
            ) : (
              creatureImage
            )}
          </div>
        </div>
      </HabitatBackground>
      <div className="grid shrink-0 p-4">
        <div
          className={`col-start-1 row-start-1 ${
            activeCare !== null ? 'invisible pointer-events-none' : ''
          }`.trim()}
          aria-hidden={activeCare !== null || undefined}
        >
          <CareActionBar
            needs={needs}
            petCooldownMs={getPetCooldownRemainingMs(creature.needs, now)}
            disabled={activeCare !== null || wakingFor !== null}
            onAction={handleCareAction}
          />
        </div>
        {activeCare !== null ? (
          <div className="col-start-1 row-start-1 h-full">
            <CarePromptBar message={careMessage} />
          </div>
        ) : null}
      </div>
    </main>
  )
}
