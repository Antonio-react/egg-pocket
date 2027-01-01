import { useRef, useState } from 'react'
import { getTimeOfDay } from '../game/timeOfDay.ts'
import type { SaveData, TimeOfDay } from '../game/types.ts'
import { APP_VERSION, hasSavedProgress } from '../storage/appVersion.ts'
import type { AppVersionStore } from '../storage/appVersion.ts'
import type { SaveRepository } from '../storage/SaveRepository.ts'
import {
  RETRO_BUTTON_ENABLED_CLASS,
  RETRO_FRAME_CLASS,
} from '../ui/components/metadata.ts'
import { LAYERED_CREATURE_ASSETS } from '../ui/creatures/assets.ts'
import { getNextMoment, TEST_MOMENTS } from './testClock.ts'
import { getTestGameUrl } from './testGame.ts'
import {
  advanceTime,
  clearPetCooldown,
  getTestCreatureGroups,
  placeTestCreature,
  toggleTestStage,
} from './timeTravel.ts'

// Los bebés tienen siempre sus dibujos; las demás fases, cuando están sus capas.
const CREATURE_GROUPS = getTestCreatureGroups(
  (speciesId, stage) =>
    stage === 1 || LAYERED_CREATURE_ASSETS[speciesId]?.[stage] !== undefined,
)

const MINUTE_MS = 60 * 1000
const HOUR_MS = 60 * MINUTE_MS

/**
 * Tamaños de móvil para probar: el ancho mínimo, el de referencia, un Android
 * corriente y el iPhone con y sin barra.
 */
const PHONES = [
  { id: 'small', label: '320 × 568', width: 320, height: 568 },
  { id: 'base', label: '375 × 667', width: 375, height: 667 },
  { id: 'android', label: '393 × 740 (Android)', width: 393, height: 740 },
  { id: 'safari', label: '440 × 763 (Safari)', width: 440, height: 763 },
  { id: 'tall', label: '440 × 894 (sin barra)', width: 440, height: 894 },
] as const

type PhoneId = (typeof PHONES)[number]['id'] | 'full'

/**
 * Saltos de tiempo: texto del botón, nombre para lectores de pantalla y aviso al
 * pulsarlo. Cada número lleva su color para no confundir unos con otros.
 */
const TIME_JUMPS = [
  {
    amount: '1',
    unit: 'minuto',
    colorClass: 'text-[#1d5fbf]',
    name: 'Adelantar 1 minuto',
    ms: MINUTE_MS,
    notice: 'Ha pasado 1 minuto.',
  },
  {
    amount: '10',
    unit: 'minutos',
    // En un móvil de 320 px, «10 minutos» no cabe en una línea.
    narrowUnit: 'min',
    colorClass: 'text-[#b35900]',
    name: 'Adelantar 10 minutos',
    ms: 10 * MINUTE_MS,
    notice: 'Han pasado 10 minutos: si había fuego, ya se ha apagado.',
  },
  {
    amount: '1',
    unit: 'hora',
    colorClass: 'text-[#7a35b0]',
    name: 'Adelantar 1 hora',
    ms: HOUR_MS,
    notice: 'Ha pasado 1 hora: el huevo ya puede abrirse.',
  },
  {
    amount: '4',
    unit: 'horas',
    colorClass: 'text-[#c0301f]',
    name: 'Adelantar 4 horas',
    ms: 4 * HOUR_MS,
    notice: 'Han pasado 4 horas: Oak saluda al volver.',
  },
  {
    amount: '12',
    unit: 'horas',
    colorClass: 'text-[#1f7a3d]',
    name: 'Adelantar 12 horas',
    ms: 12 * HOUR_MS,
    notice: 'Han pasado 12 horas: las necesidades han bajado.',
  },
] as const

const MOMENT_TEXT: Readonly<
  Record<TimeOfDay, { label: string; notice: string }>
> = {
  day: { label: 'Día', notice: 'En el juego es de día.' },
  afternoon: { label: 'Tarde', notice: 'En el juego es por la tarde.' },
  night: { label: 'Noche', notice: 'En el juego es de noche.' },
}

const EMPTY_SAVE: SaveData = {
  version: 1,
  playerName: null,
  lastVisitAt: null,
  creature: null,
}

const BUTTON_CLASS = `${RETRO_BUTTON_ENABLED_CLASS} min-h-12 w-full px-1 pt-1 pb-2 text-sm leading-tight font-semibold`

export interface TestPageProps {
  repository: SaveRepository
  versionStore?: AppVersionStore
}

/**
 * Página de pruebas (`?pruebas`): el juego dentro de un móvil, con botones para
 * adelantar el tiempo, verlo de día, de tarde o de noche y revisar cada pantalla sin
 * esperar. Usa su propia partida: la del juego no se toca.
 */
export function TestPage({ repository, versionStore }: TestPageProps) {
  // En un móvil de verdad, el juego ocupa todo el ancho; en el ordenador, un móvil de 375.
  const [phone, setPhone] = useState<PhoneId>(() =>
    window.innerWidth < 500 ? 'full' : 'base',
  )
  const gameRef = useRef<HTMLIFrameElement>(null)
  // Cada cambio de partida vuelve a abrir el juego, como al cerrar y abrir la app.
  const [round, setRound] = useState(0)
  const [notice, setNotice] = useState('')
  const [moment, setMoment] = useState<TimeOfDay | null>(null)
  // Al adelantar el tiempo se vuelve directo al juego: la intro cada vez, cansa.
  const [skipIntro, setSkipIntro] = useState(false)
  // Mientras no se pulsa el botón, el juego va con la hora real.
  const [realMoment] = useState(() => getTimeOfDay(Date.now()))
  const shownMoment = moment ?? realMoment

  function reopen(label: string, withIntro = true) {
    setNotice(label)
    setSkipIntro(!withIntro)
    setRound((current) => current + 1)
  }

  async function change(
    label: string,
    update: (save: SaveData) => SaveData,
    withIntro = false,
  ) {
    const save = await repository.load()
    await repository.save(update(save))
    reopen(label, withIntro)
  }

  async function simulateUpdate() {
    if (!hasSavedProgress(await repository.load())) {
      setNotice(
        'Sin partida no sale, igual que al instalar. Empieza una antes.',
      )
      return
    }
    versionStore?.setSeenVersion('previous')
    reopen('Se abrirá con la pantalla de actualización.')
  }

  const size = PHONES.find((option) => option.id === phone)

  return (
    <main className="flex min-h-dvh flex-col items-center gap-3 bg-[#e6e4dc] p-3 text-[#23263b]">
      <h1 className="text-lg font-bold">EggPocket · pruebas</h1>

      <div
        className={`flex w-full max-w-md flex-col gap-3 p-4 ${RETRO_FRAME_CLASS}`}
      >
        {/* Seis columnas: filas de 2, 3 y 1 botones, todas de la misma altura. */}
        <div className="grid auto-rows-fr grid-cols-6 gap-2">
          <button
            type="button"
            className={`${BUTTON_CLASS} col-span-3`}
            onClick={() => {
              versionStore?.setSeenVersion(APP_VERSION)
              void change('Partida nueva.', () => EMPTY_SAVE, true)
            }}
          >
            Empezar de cero
          </button>
          <button
            type="button"
            className={`${BUTTON_CLASS} col-span-3`}
            onClick={() => reopen('Juego cerrado y abierto otra vez.')}
          >
            Cerrar y abrir
          </button>
          {TIME_JUMPS.map((jump) => (
            <button
              key={jump.name}
              type="button"
              aria-label={jump.name}
              className={`${BUTTON_CLASS} col-span-2`}
              onClick={() =>
                change(jump.notice, (save) => advanceTime(save, jump.ms))
              }
            >
              <span className={`text-xl font-bold ${jump.colorClass}`}>
                {jump.amount}
              </span>{' '}
              {'narrowUnit' in jump ? (
                <>
                  <span className="min-[375px]:hidden">{jump.narrowUnit}</span>
                  <span className="hidden min-[375px]:inline">{jump.unit}</span>
                </>
              ) : (
                jump.unit
              )}
            </button>
          ))}
          <button
            type="button"
            className={`${BUTTON_CLASS} col-span-2`}
            onClick={() =>
              change('«Mimar» ya está disponible.', clearPetCooldown)
            }
          >
            Quitar espera Mimar
          </button>
          <button
            type="button"
            aria-label={`Cambiar el momento del día. Ahora: ${MOMENT_TEXT[shownMoment].label}`}
            className={`${BUTTON_CLASS} col-span-6`}
            onClick={() => {
              const next = getNextMoment(shownMoment)
              setMoment(next)
              reopen(MOMENT_TEXT[next].notice, false)
            }}
          >
            <span className="grid grid-cols-3 gap-2 px-1">
              {TEST_MOMENTS.map((option) => (
                <span
                  key={option}
                  data-selected={option === shownMoment}
                  className="rounded-[4px] py-1 data-[selected=true]:bg-[#23263b] data-[selected=true]:text-[#fbf7e9]"
                >
                  {MOMENT_TEXT[option].label}
                </span>
              ))}
            </span>
          </button>
          <button
            type="button"
            className={`${BUTTON_CLASS} col-span-6`}
            onClick={() =>
              change('Fase cambiada (bebé / juvenil).', toggleTestStage)
            }
          >
            Cambiar fase (bebé / juvenil)
          </button>
          <button
            type="button"
            className={`${BUTTON_CLASS} col-span-6`}
            onClick={simulateUpdate}
          >
            Simular actualización
          </button>
        </div>

        {CREATURE_GROUPS.map(({ stage, title, creatures }) => (
          <div
            key={stage}
            role="group"
            aria-label={title}
            className="flex flex-col gap-1"
          >
            <h2 className="text-sm font-bold">{title}</h2>
            <div className="grid grid-cols-2 gap-2 min-[375px]:grid-cols-3">
              {creatures.map(({ id, name }) => (
                <button
                  key={id}
                  type="button"
                  className={BUTTON_CLASS}
                  onClick={() => {
                    void change(`${name}, en la casa.`, (save) =>
                      placeTestCreature(save, id, stage, Date.now()),
                    )
                    // Baja hasta el juego, para verlo entero a su tamaño.
                    gameRef.current?.scrollIntoView()
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        ))}

        <label className="flex flex-col gap-1 text-sm font-bold">
          Tamaño del móvil
          <select
            value={phone}
            onChange={(event) => setPhone(event.target.value as PhoneId)}
            className="min-h-12 w-full rounded-[6px] border-4 border-[#66666d] bg-[#fbf7e9] px-2 text-base font-semibold"
          >
            <option value="full">Toda la pantalla</option>
            {PHONES.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p role="status" className="min-h-5 text-center text-sm">
        {notice}
      </p>

      <iframe
        key={round}
        ref={gameRef}
        title="El juego"
        src={getTestGameUrl(moment, skipIntro)}
        className={
          size
            ? 'box-content rounded-[28px] border-8 border-[#191b29] bg-[#2b2b2e]'
            : // Sin marco y de lado a lado: todo sale al tamaño que tiene en el juego.
              '-mx-3 h-dvh w-[calc(100%+1.5rem)] bg-[#2b2b2e]'
        }
        width={size?.width}
        height={size?.height}
      />

      <p className="max-w-xl text-center text-xs">
        De noche (desde las 19:00 en invierno, las 21:00 en primavera y otoño y
        las 22:00 en verano) la criatura duerme. El botón «Día · Tarde · Noche»
        cambia el momento sin tocar las barras; al recargar esta página vuelve
        la hora real. Los demás botones cambian solo la partida de pruebas: la
        de tu juego no se toca.
      </p>
      <p className="max-w-xl text-center text-xs">
        De 23:00 a 7:00 las barras bajan a la mitad. Los botones de minutos y
        horas adelantan el tiempo como si hubiera pasado hasta ahora: a las
        15:00, «12 horas» cuenta desde las 3:00, así que de 3:00 a 7:00 bajan a
        la mitad.
      </p>
    </main>
  )
}
