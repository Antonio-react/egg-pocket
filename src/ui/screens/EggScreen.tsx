import { useEffect, useState } from 'react'
import {
  getHatchCountdownStage,
  getTimeUntilHatchMs,
  getWarmCooldownRemainingMs,
  isHatched,
} from '../../game/egg.ts'
import type { HatchCountdownStage } from '../../game/egg.ts'
import {
  EGG_COLD_MESSAGE,
  EGG_HATCHING_MESSAGE,
  EGG_HATCHING_PROGRESS_MESSAGE,
  EGG_WARM_MESSAGE,
  getBornMessage,
} from '../../game/eggMessage.ts'
import { getSpecies } from '../../game/data/species.ts'
import type { EggState, SpeciesId, Timestamp } from '../../game/types.ts'
import { useThemeColor } from '../../hooks/useThemeColor.ts'
import { HabitatBackground, SKY_TOP_COLORS } from '../backgrounds/index.ts'
import { ActionButton, DialogueBox, DialogueSlot } from '../components/index.ts'
import { formatClock } from '../components/metadata.ts'
import { Egg, HatchAnimation, type HatchStage } from '../creatures/index.ts'
import { BOTTOM_BAR_CLASS, SCREEN_BACKGROUND_CLASS } from './metadata.ts'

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
  useThemeColor(SKY_TOP_COLORS[species].night)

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

  const message =
    hatchStage === 'born'
      ? getBornMessage(getSpecies(species).name)
      : hatchStage === 'hatching'
        ? EGG_HATCHING_PROGRESS_MESSAGE
        : hatched
          ? EGG_HATCHING_MESSAGE
          : !fireLit
            ? EGG_COLD_MESSAGE
            : warmHintShown
              ? EGG_WARM_MESSAGE
              : null

  const eggImage = (
    <Egg species={species} warming={fireLit} readyToHatch={hatched} />
  )

  // Todas las frases que pueden salir: la más larga marca el alto del hueco del cuadro,
  // así el paisaje no salta al aparecer, cambiar o quitarse la frase.
  const allMessages = [
    EGG_COLD_MESSAGE,
    EGG_WARM_MESSAGE,
    EGG_HATCHING_MESSAGE,
    EGG_HATCHING_PROGRESS_MESSAGE,
    getBornMessage(getSpecies(species).name),
  ]

  const dialogue = hatchDone ? (
    <DialogueBox
      className={FITTED_DIALOGUE_CLASS}
      tapAnywhere
      onClick={onHatch}
    >
      {message}
    </DialogueBox>
  ) : (
    message !== null && (
      <DialogueBox className={FITTED_DIALOGUE_CLASS}>{message}</DialogueBox>
    )
  )

  // Con la flecha, el toque vale en toda la pantalla: por encima del paisaje.
  const bottom = (
    <div
      className={`relative flex flex-col gap-3 ${BOTTOM_BAR_CLASS} ${hatchDone ? 'z-20' : ''}`}
    >
      {/* Destello de la eclosión: cubre la pantalla un instante, por detrás del cuadro.
          Va aquí y no en el paisaje, que recorta lo que se sale: Safari cortaba el
          destello ahí y el suelo se quedaba oscuro. */}
      {hatching && (
        <div
          aria-hidden="true"
          className="animate-hatch-flash pointer-events-none fixed inset-0 bg-white opacity-0"
        />
      )}
      {/* Sobre el suelo, el cuadro se apoya junto a la cuenta: el hueco que sobra es más suelo. */}
      <DialogueSlot reserve={allMessages} align="bottom">
        {!hatched && dialogue}
      </DialogueSlot>
      {/* Al eclosionar se esconden, pero guardan su sitio para que el huevo no se mueva. */}
      <div
        aria-hidden={hatched || undefined}
        className={`flex flex-col gap-3 ${hatched ? 'invisible' : ''}`}
      >
        <p className="font-pixel-body text-center text-[22px] leading-none text-[#c9cbe0] tabular-nums">
          Nacerá en{' '}
          {/* El color dice si hay fuego (la cuenta va a 1,5×); el latido, que falta poco. */}
          <span
            className={
              getClockClass(getHatchCountdownStage(egg, now), fireLit) ||
              undefined
            }
          >
            {formatClock(getTimeUntilHatchMs(egg, now))}
          </span>
        </p>
        <ActionButton
          label="Dar calor"
          icon="flame"
          cooldownMs={getWarmCooldownRemainingMs(egg, now)}
          onClick={handleWarm}
          onDisabledClick={() => setWarmHintTap((tap) => tap + 1)}
        />
      </div>
      {/* Con el huevo listo ya no queda nada debajo: el cuadro baja al fondo. */}
      {hatched && (
        <div className="absolute inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))]">
          {dialogue}
        </div>
      )}
    </div>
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
        ground={bottom}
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
    </main>
  )
}

/**
 * Latido de los últimos 5 minutos, de 5 a 1: cada minuto late más deprisa, y en el
 * último crece más para que se note que está a punto. Clases enteras para Tailwind.
 */
const BEAT_CLASSES: Record<number, string> = {
  5: '[--beat-duration:1.6s] [--beat-scale:1.08]',
  4: '[--beat-duration:1.4s] [--beat-scale:1.08]',
  3: '[--beat-duration:1.2s] [--beat-scale:1.08]',
  2: '[--beat-duration:1s] [--beat-scale:1.08]',
  1: '[--beat-duration:0.8s] [--beat-scale:1.16]',
}

/**
 * Clases de los números de la cuenta. Cuanto menos falta, más «se calienta» el color
 * (gris, naranja, rojizo); el fuego hace que cambie de color.
 */
function getClockClass(stage: HatchCountdownStage, fireLit: boolean): string {
  switch (stage.phase) {
    case 'normal':
      return fireLit ? 'animate-egg-clock-warm' : ''
    case 'soon':
      return fireLit ? 'animate-egg-clock-hot' : 'text-[#ff9a1f]'
    case 'imminent':
      return `animate-egg-clock-beat ${fireLit ? 'text-[#ff4d12]' : 'text-[#ff9a1f]'} ${BEAT_CLASSES[stage.minutesLeft]}`
  }
}
