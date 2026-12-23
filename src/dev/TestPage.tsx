import { useState } from 'react'
import type { SaveData } from '../game/types.ts'
import type { SaveRepository } from '../storage/SaveRepository.ts'
import { advanceTime, clearPetCooldown } from './timeTravel.ts'

const MINUTE_MS = 60 * 1000
const HOUR_MS = 60 * MINUTE_MS
const TEN_MINUTES_MS = 10 * MINUTE_MS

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

const EMPTY_SAVE: SaveData = {
  version: 1,
  playerName: null,
  lastVisitAt: null,
  creature: null,
}

const BUTTON_CLASS =
  'min-h-11 cursor-pointer rounded-lg border-2 border-[#23263b] bg-white px-3 text-sm font-semibold text-[#23263b] active:bg-[#e6e4dc]'

export interface TestPageProps {
  repository: SaveRepository
}

/**
 * Página de pruebas (`?pruebas`): el juego dentro de un móvil, con botones para
 * adelantar el tiempo y revisar cada pantalla sin esperar. Cambia la partida
 * guardada en este navegador.
 */
export function TestPage({ repository }: TestPageProps) {
  // En un móvil de verdad, el juego ocupa todo el ancho; en el ordenador, un móvil de 375.
  const [phone, setPhone] = useState<PhoneId>(() =>
    window.innerWidth < 500 ? 'full' : 'base',
  )
  // Cada cambio de partida vuelve a abrir el juego, como al cerrar y abrir la app.
  const [round, setRound] = useState(0)
  const [notice, setNotice] = useState('')

  async function change(label: string, update: (save: SaveData) => SaveData) {
    const save = await repository.load()
    await repository.save(update(save))
    setNotice(label)
    setRound((current) => current + 1)
  }

  function reopen() {
    setNotice('Juego cerrado y abierto otra vez.')
    setRound((current) => current + 1)
  }

  const size = PHONES.find((option) => option.id === phone)

  return (
    <main className="flex min-h-dvh flex-col items-center gap-3 bg-[#e6e4dc] p-3 text-[#23263b]">
      <h1 className="text-lg font-bold">EggPocket · pruebas</h1>

      <div className="flex max-w-xl flex-wrap justify-center gap-2">
        <button
          type="button"
          className={BUTTON_CLASS}
          onClick={() => change('Partida nueva.', () => EMPTY_SAVE)}
        >
          Empezar de cero
        </button>
        <button type="button" className={BUTTON_CLASS} onClick={reopen}>
          Cerrar y volver a abrir
        </button>
        <button
          type="button"
          className={BUTTON_CLASS}
          onClick={() =>
            change('Ha pasado 1 minuto.', (save) =>
              advanceTime(save, MINUTE_MS),
            )
          }
        >
          Adelantar 1 minuto
        </button>
        <button
          type="button"
          className={BUTTON_CLASS}
          onClick={() =>
            change(
              'Han pasado 10 minutos: si había fuego, ya se ha apagado.',
              (save) => advanceTime(save, TEN_MINUTES_MS),
            )
          }
        >
          Adelantar 10 minutos
        </button>
        <button
          type="button"
          className={BUTTON_CLASS}
          onClick={() =>
            change('Ha pasado 1 hora: el huevo ya puede abrirse.', (save) =>
              advanceTime(save, HOUR_MS),
            )
          }
        >
          Adelantar 1 hora
        </button>
        <button
          type="button"
          className={BUTTON_CLASS}
          onClick={() =>
            change('Han pasado 4 horas: Oak saluda al volver.', (save) =>
              advanceTime(save, 4 * HOUR_MS),
            )
          }
        >
          Adelantar 4 horas
        </button>
        <button
          type="button"
          className={BUTTON_CLASS}
          onClick={() =>
            change('Han pasado 12 horas: las necesidades han bajado.', (save) =>
              advanceTime(save, 12 * HOUR_MS),
            )
          }
        >
          Adelantar 12 horas
        </button>
        <button
          type="button"
          className={BUTTON_CLASS}
          onClick={() =>
            change('«Mimar» ya está disponible.', clearPetCooldown)
          }
        >
          Quitar la espera de Mimar
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
        <span>Tamaño:</span>
        <select
          value={phone}
          onChange={(event) => setPhone(event.target.value as PhoneId)}
          className="min-h-11 rounded-lg border-2 border-[#23263b] bg-white px-2"
        >
          <option value="full">Toda la pantalla</option>
          {PHONES.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <p role="status" className="min-h-5 text-sm">
        {notice}
      </p>

      <iframe
        key={round}
        title="El juego"
        src="/"
        className={
          size
            ? 'box-content rounded-[28px] border-8 border-[#191b29] bg-[#2b2b2e]'
            : 'h-[85dvh] w-full rounded-xl border-4 border-[#191b29] bg-[#2b2b2e]'
        }
        width={size?.width}
        height={size?.height}
      />

      <p className="max-w-xl text-center text-xs">
        De noche (desde las 19:00 en invierno, las 21:00 en primavera y otoño y
        las 22:00 en verano) la criatura duerme: se ve con la hora real del
        móvil. Estos botones cambian la partida guardada en este navegador.
      </p>
      <p className="max-w-xl text-center text-xs">
        De 23:00 a 7:00 las barras bajan a la mitad. «Adelantar» cuenta como si
        ese tiempo hubiera pasado hasta ahora: a las 15:00, «Adelantar 12 horas»
        cuenta desde las 3:00, así que de 3:00 a 7:00 bajan a la mitad.
      </p>
    </main>
  )
}
