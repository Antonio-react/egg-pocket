/**
 * Galería PROVISIONAL para revisar los sprites de la tarea 1.6 (#11) en la
 * URL de previsualización. Se sustituirá por las pantallas reales del juego al
 * implementar las tareas 1.8 (#13) y 1.9 (#14).
 */
import { useEffect, useState } from 'react'
import { SPECIES_LIST } from './game/data/species.ts'
import type { Mood } from './game/types.ts'
import {
  Campfire,
  Creature,
  Egg,
  preloadSpeciesAssets,
} from './ui/creatures/index.ts'

const MOOD_OPTIONS: ReadonlyArray<{ id: Mood; label: string }> = [
  { id: 'happy', label: 'Contenta' },
  { id: 'normal', label: 'Normal' },
  { id: 'sad', label: 'Triste' },
  { id: 'dirty', label: 'Sucia' },
  { id: 'sleeping', label: 'Dormida' },
]

export function App() {
  const [selectedMood, setSelectedMood] = useState<Mood>('normal')
  const [warming, setWarming] = useState(true)
  const [readyToHatch, setReadyToHatch] = useState(false)
  const [animated, setAnimated] = useState(true)

  useEffect(() => {
    for (const species of SPECIES_LIST) {
      preloadSpeciesAssets(species.id, 1)
    }
  }, [])

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 bg-slate-50 px-4 py-6 text-slate-900">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-emerald-700">
            EggPocket
          </h1>
          <p className="text-xs text-slate-600">
            Galería provisional · Fase 1 (bebés, huevos y fogata)
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAnimated((current) => !current)}
          className="min-h-11 min-w-11 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs active:scale-95"
        >
          {animated ? 'Animación: Sí' : 'Animación: No'}
        </button>
      </header>

      <section
        aria-labelledby="creatures-heading"
        className="flex flex-col gap-3"
      >
        <h2
          id="creatures-heading"
          className="text-sm font-semibold text-slate-800"
        >
          Criaturas bebé por ánimo
        </h2>

        <div
          role="group"
          aria-label="Seleccionar estado de ánimo"
          className="grid grid-cols-3 gap-2 sm:grid-cols-5"
        >
          {MOOD_OPTIONS.map((option) => {
            const active = selectedMood === option.id
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setSelectedMood(option.id)}
                className={`min-h-11 rounded-xl px-2 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-700'
                }`}
              >
                {option.label}
              </button>
            )
          })}
        </div>

        <div className="grid grid-cols-3 gap-2">
          {SPECIES_LIST.map((species) => (
            <article
              key={species.id}
              className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white px-2 pt-4 pb-2 shadow-xs"
            >
              <Creature
                species={species.id}
                stage={1}
                mood={selectedMood}
                animated={animated}
                className="h-28 w-28"
              />
              <span className="mt-1 text-xs font-semibold text-slate-800">
                {species.name}
              </span>
            </article>
          ))}
        </div>

        <details className="rounded-2xl border border-slate-200 bg-white p-3">
          <summary className="flex min-h-11 cursor-pointer items-center text-xs font-semibold text-slate-700">
            Ver los 15 estados completos (3 × 5)
          </summary>
          <div className="mt-3 flex flex-col gap-3">
            {SPECIES_LIST.map((species) => (
              <div key={species.id} className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-slate-700">
                  {species.name}
                </span>
                <div className="grid grid-cols-5 gap-1">
                  {MOOD_OPTIONS.map((option) => (
                    <div
                      key={option.id}
                      className="flex flex-col items-center rounded-lg bg-slate-50 px-1 pt-2.5 pb-1"
                    >
                      <Creature
                        species={species.id}
                        stage={1}
                        mood={option.id}
                        animated={animated}
                        className="h-14 w-14"
                      />
                      <span className="text-[10px] text-slate-500">
                        {option.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </details>
      </section>

      <section aria-labelledby="eggs-heading" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="eggs-heading"
            className="text-sm font-semibold text-slate-800"
          >
            Huevos y fogata
          </h2>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setWarming((current) => !current)}
              className={`min-h-11 rounded-xl px-3 py-2 text-xs font-semibold ${
                warming
                  ? 'bg-amber-500 text-white'
                  : 'border border-slate-200 bg-white text-slate-700'
              }`}
            >
              {warming ? 'Fogata encendida' : 'Fogata apagada'}
            </button>
            <button
              type="button"
              onClick={() => setReadyToHatch((current) => !current)}
              className={`min-h-11 rounded-xl px-3 py-2 text-xs font-semibold ${
                readyToHatch
                  ? 'bg-emerald-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700'
              }`}
            >
              {readyToHatch ? 'Listo' : 'Incubando'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {SPECIES_LIST.map((species) => (
            <article
              key={species.id}
              className="flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-900/95 p-2 text-white shadow-xs"
            >
              <Egg
                species={species.id}
                warming={warming}
                readyToHatch={readyToHatch}
                animated={animated}
                showCampfire
              />
              <span className="mt-1 text-xs font-semibold">{species.name}</span>
            </article>
          ))}
        </div>

        <div className="flex items-center justify-around rounded-2xl border border-slate-200 bg-slate-900/95 p-3 text-xs text-slate-200">
          <div className="flex flex-col items-center gap-1">
            <Campfire lit={false} animated={animated} className="h-20 w-24" />
            <span>Apagada</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <Campfire lit animated={animated} className="h-20 w-24" />
            <span>Encendida</span>
          </div>
        </div>
      </section>
    </main>
  )
}
