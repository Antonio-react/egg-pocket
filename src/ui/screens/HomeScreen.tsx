import { useEffect, useRef, useState } from 'react'
import {
  calculateMood,
  getCurrentNeeds,
  getPetCooldownRemainingMs,
  hasEggshellBits,
} from '../../game/needs.ts'
import { isAsleep, isSleepTime, touchCreature } from '../../game/sleep.ts'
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
  CleanInteraction,
  Creature,
  PetInteraction,
  preloadCareAssets,
} from '../creatures/index.ts'
import { SCREEN_BACKGROUND_CLASS } from './metadata.ts'

type ActiveCare = 'clean' | 'pet' | null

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
 * los botones de cuidar. De noche duerme; tocarla o cuidarla la despierta si puede.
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
  const [activeCare, setActiveCare] = useState<ActiveCare>(null)
  const [careMessage, setCareMessage] = useState('')
  const [careDone, setCareDone] = useState(false)
  const careStepRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    preloadCareAssets()
  }, [])

  const needs = getCurrentNeeds(creature.needs, now)
  const energy = creature.energy.current
  // El día que nace es una excepción: no se duerme mientras sigas en el juego.
  const sleepTime = !justHatched && isSleepTime(now, energy)
  const peeking = peekUntil !== null && now < peekUntil
  // Mientras abre un ojo sigue dormida, aunque luego se vaya a despertar.
  const sleeping = sleepTime && (isAsleep(now, energy, awakeUntil) || peeking)
  const timeOfDay = getTimeOfDay(now)
  const mood = calculateMood(needs, {
    isNight: sleepTime,
    awakeAtNight: !sleeping,
    peeking,
  })
  const eggshell = hasEggshellBits(creature.needs)

  function touch() {
    if (peeking) return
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

  function handleCareAction(action: CareAction) {
    if (activeCare !== null) return

    if (action === 'feed') {
      touch()
      onCareAction(action)
      return
    }

    const touchedAt = refreshNow()
    const result = touchCreature({
      now: touchedAt,
      needs: getCurrentNeeds(creature.needs, touchedAt),
      energy,
      awakeUntil,
    })
    const cannotWake =
      sleepTime &&
      isAsleep(touchedAt, energy, awakeUntil) &&
      result.awakeUntil === null

    if (cannotWake) {
      setPeekUntil(result.peekUntil)
      return
    }

    // Al empezar Limpiar o Mimar se despierta al instante para que no interfiera
    // la espera del ojo entreabierto con la interacción del dedo.
    setPeekUntil(null)
    setAwakeUntil(result.awakeUntil)
    setCareDone(false)
    setCareMessage(
      action === 'clean'
        ? 'Frota con el dedo hasta que quede limpio.'
        : 'Acaríciale la cabeza con el dedo.',
    )
    setActiveCare(action)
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
    setCareDone(false)
  }

  const careActionNode =
    activeCare === 'clean' ? (
      <CleanInteraction
        species={creature.speciesId}
        stage={creature.stage}
        mood={mood}
        timeOfDay={timeOfDay}
        eggshell={eggshell}
        className="h-40 w-40"
        stepRef={careStepRef}
        onMessageChange={setCareMessage}
        onApply={() => {
          setCareDone(true)
          onCareAction('clean')
        }}
        onComplete={handleCareComplete}
      />
    ) : activeCare === 'pet' ? (
      <PetInteraction
        species={creature.speciesId}
        stage={creature.stage}
        mood={mood}
        timeOfDay={timeOfDay}
        eggshell={eggshell}
        className="h-40 w-40"
        stepRef={careStepRef}
        onMessageChange={setCareMessage}
        onApply={() => {
          setCareDone(true)
          onCareAction('pet')
        }}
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
            disabled={activeCare !== null}
            onAction={handleCareAction}
          />
        </div>
        {activeCare !== null ? (
          <div className="col-start-1 row-start-1 h-full">
            <CarePromptBar
              message={careMessage}
              actionLabel={activeCare === 'clean' ? 'Frotar' : 'Acariciar'}
              actionDisabled={careDone}
              onAction={() => careStepRef.current?.()}
            />
          </div>
        ) : null}
      </div>
    </main>
  )
}
