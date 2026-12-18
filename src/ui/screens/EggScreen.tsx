import { useEffect, useState } from 'react'
import {
  getTimeUntilHatchMs,
  getWarmCooldownRemainingMs,
  isHatched,
} from '../../game/egg.ts'
import {
  EGG_COLD_MESSAGE,
  EGG_HATCHING_ACTION,
  EGG_HATCHING_NOTICE,
  EGG_HATCHING_PROGRESS_MESSAGE,
  EGG_WARM_MESSAGE,
  getBornMessage,
} from '../../game/eggMessage.ts'
import { getSpecies } from '../../game/data/species.ts'
import type { EggState, SpeciesId, Timestamp } from '../../game/types.ts'
import { HabitatBackground } from '../backgrounds/index.ts'
import { ActionButton, DialogueBox } from '../components/index.ts'
import { formatCooldown } from '../components/metadata.ts'
import { Egg, HatchAnimation, type HatchStage } from '../creatures/index.ts'
import { SCREEN_BACKGROUND_CLASS } from './metadata.ts'

export interface EggScreenProps {
  species: SpeciesId
  egg: EggState
  now: Timestamp
  onWarm: () => void
  onHatch: () => void
}

/** Lo que dura a la vista el aviso del fuego caliente: la frase se escribe en ~1,5 s y queda ~2,5 s más. */
const WARM_HINT_DURATION_MS = 4000

/** Cuadro de texto que se ajusta a su frase, sin el alto mínimo por defecto. */
const FITTED_DIALOGUE_CLASS = 'min-h-0!'

/**
 * Pantalla del huevo: siempre de noche, con la fogata encendida mientras no se
 * puede volver a dar calor. Cuando llega la hora, el huevo se toca para abrirlo.
 */
export function EggScreen({
  species,
  egg,
  now,
  onWarm,
  onHatch,
}: EggScreenProps) {
  // Con el fuego encendido no hay texto, salvo un momento al tocar el botón desactivado.
  // Cada toque cambia el número, así que vuelve a salir y la cuenta empieza de cero.
  const [warmHintTap, setWarmHintTap] = useState(0)
  // Tras tocar el huevo listo: la animación ocupa su sitio y, al terminar, nace.
  const [hatching, setHatching] = useState(false)
  // Momento de la eclosión, para cambiar el texto: «¡Está naciendo!» y «¡Ha nacido…!».
  const [hatchStage, setHatchStage] = useState<HatchStage | null>(null)
  // Al acabar la animación sale la flecha; se pasa a Oak cuando el jugador toca,
  // por si quiere quedarse un rato mirando a su criatura.
  const [hatchDone, setHatchDone] = useState(false)
  const warmHintShown = warmHintTap > 0

  useEffect(() => {
    if (warmHintTap === 0) return
    const id = setTimeout(() => setWarmHintTap(0), WARM_HINT_DURATION_MS)
    return () => clearTimeout(id)
  }, [warmHintTap])

  const hatched = isHatched(egg, now)
  // Al llegar la hora el fuego se apaga, aunque le quedaran minutos, para que no se queme al nacer.
  const fireLit = !hatched && getWarmCooldownRemainingMs(egg, now) > 0

  function handleWarm() {
    setWarmHintTap(0)
    onWarm()
  }

  // El aviso a la izquierda y «Tócalo.» centrado en el hueco que queda a su derecha.
  const message =
    hatchStage === 'born' ? (
      getBornMessage(getSpecies(species).name)
    ) : hatchStage === 'hatching' ? (
      EGG_HATCHING_PROGRESS_MESSAGE
    ) : hatched ? (
      <span className="flex flex-wrap gap-x-4">
        <span>{EGG_HATCHING_NOTICE}</span>
        <span className="flex-1 text-center">{EGG_HATCHING_ACTION}</span>
      </span>
    ) : !fireLit ? (
      EGG_COLD_MESSAGE
    ) : warmHintShown ? (
      EGG_WARM_MESSAGE
    ) : null

  const eggImage = (
    <Egg species={species} warming={fireLit} readyToHatch={hatched} />
  )

  return (
    <main
      className={`mx-auto flex h-full w-full max-w-md flex-col ${SCREEN_BACKGROUND_CLASS}`}
    >
      <HabitatBackground
        species={species}
        timeOfDay="night"
        now={now}
        className="min-h-0 flex-1"
      >
        <div className="flex h-full items-end justify-center pb-[12%]">
          {hatching ? (
            <HatchAnimation
              species={species}
              onStageChange={setHatchStage}
              onComplete={() => setHatchDone(true)}
            />
          ) : hatched ? (
            <button
              type="button"
              onClick={() => setHatching(true)}
              aria-label="Abrir el huevo"
              className="cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
            >
              {eggImage}
            </button>
          ) : (
            eggImage
          )}
        </div>
      </HabitatBackground>
      {/* Con la flecha, el toque vale en toda la pantalla: por encima del paisaje. */}
      <div
        className={`flex shrink-0 flex-col gap-3 p-4 ${hatchDone ? 'relative z-20' : ''}`}
      >
        {hatchDone ? (
          <DialogueBox
            className={FITTED_DIALOGUE_CLASS}
            tapAnywhere
            onClick={onHatch}
          >
            {message}
          </DialogueBox>
        ) : (
          message !== null && (
            <DialogueBox className={FITTED_DIALOGUE_CLASS}>
              {message}
            </DialogueBox>
          )
        )}
        {!hatched && (
          <>
            <p className="font-pixel-body text-center text-[22px] leading-none text-[#c9cbe0] tabular-nums">
              Nacerá en {formatCooldown(getTimeUntilHatchMs(egg, now))}
            </p>
            <ActionButton
              label="Dar calor"
              icon="flame"
              cooldownMs={getWarmCooldownRemainingMs(egg, now)}
              onClick={handleWarm}
              onDisabledClick={() => setWarmHintTap((tap) => tap + 1)}
            />
          </>
        )}
      </div>
    </main>
  )
}
