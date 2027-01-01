import { useEffect, useEffectEvent, useState } from 'react'
import { getCurrentEnergy } from '../../game/energy.ts'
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
import { useThemeColor } from '../../hooks/useThemeColor.ts'
import { HabitatBackground, SKY_TOP_COLORS } from '../backgrounds/index.ts'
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
  HOME_CREATURE_SIZE_CLASS,
  PET_MESSAGE_GUIDE,
  PetInteraction,
  SmoothSwap,
} from '../creatures/index.ts'
import { BOTTOM_BAR_CLASS, SCREEN_BACKGROUND_CLASS } from './metadata.ts'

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

  const needs = getCurrentNeeds(creature.needs, now)
  const energy = getCurrentEnergy(creature.energy, now)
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
  useThemeColor(SKY_TOP_COLORS[creature.speciesId][timeOfDay])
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
      energy: getCurrentEnergy(creature.energy, touchedAt),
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
      energy: getCurrentEnergy(creature.energy, pressedAt),
      awakeUntil,
      peekUntil,
      justHatched,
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
        energy: getCurrentEnergy(creature.energy, doneAt),
        awakeUntil,
      })
      setAwakeUntil(result.awakeUntil)
    }
    setActiveCare(null)
  }

  const creatureSizeClass = HOME_CREATURE_SIZE_CLASS[creature.stage]

  const careActionNode =
    activeCare === 'feed' ? (
      <EatAnimation
        species={creature.speciesId}
        stage={creature.stage}
        name={creature.nickname}
        mood={mood}
        timeOfDay={timeOfDay}
        eggshell={eggshell}
        className={creatureSizeClass}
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
        className={creatureSizeClass}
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
        className={creatureSizeClass}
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
      className={creatureSizeClass}
    />
  )

  return (
    <main
      className={`@container mx-auto flex h-full w-full max-w-md flex-col ${SCREEN_BACKGROUND_CLASS}`}
    >
      <HabitatBackground
        species={creature.speciesId}
        timeOfDay={timeOfDay}
        now={now}
        className="min-h-0 flex-1"
      >
        <div className="flex h-full flex-col justify-between p-3 pt-[calc(0.75rem+env(safe-area-inset-top)*1.4)]">
          <div>
            <StatusPanel
              name={creature.nickname}
              level={creature.level}
              needs={needs}
              defaultOpen={justHatched}
            />
          </div>
          <div className="grid pb-[12%]">
            <SmoothSwap
              swapKey={activeCare ?? 'idle'}
              layerClassName="col-start-1 row-start-1 flex justify-center"
            >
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
            </SmoothSwap>
          </div>
        </div>
      </HabitatBackground>
      <div className={`grid shrink-0 ${BOTTOM_BAR_CLASS}`}>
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
