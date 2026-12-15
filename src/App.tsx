/**
 * Galería PROVISIONAL para revisar los componentes de las tareas 1.6 (#11) y 1.7 (#12)
 * en la URL de previsualización. Se sustituirá por las pantallas reales del juego al
 * implementar las tareas 1.8 (#13) y 1.9 (#14).
 */
import { useEffect, useState } from 'react'
import { SPECIES_LIST } from './game/data/species.ts'
import { WARM_COOLDOWN_MS } from './game/egg.ts'
import {
  applyCareAction,
  calculateMood,
  createInitialNeeds,
  getCurrentNeeds,
  getPetCooldownRemainingMs,
  PET_COOLDOWN_MS,
} from './game/needs.ts'
import type { CareAction, Mood, Needs, NeedsState } from './game/types.ts'
import {
  ActionButton,
  CareActionBar,
  DialogueBox,
  StatusPanel,
} from './ui/components/index.ts'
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

const CARE_DIALOGUES: Readonly<Record<CareAction, string>> = {
  feed: '¡Le has dado de comer! Saciedad +30.',
  clean: '¡Está reluciente! Higiene al 100.',
  pet: '¡Qué mimo tan bueno! Felicidad +10.',
}

const STEPPED_DIALOGUES: readonly string[] = [
  '¡Hola! Pulsa esta caja para avanzar y comprobar tildes, ñ, ¿ y ¡.',
  '¡Qué bien se ven á é í ó ú ü ñ y los signos ¿ ¡ en VT323!',
  'Fin del diálogo: al llegar al último mensaje desaparece la flecha.',
]

function createPresetNeeds(values: Needs, now: number): NeedsState {
  return {
    ...values,
    satietyUpdatedAt: now,
    hygieneUpdatedAt: now,
    happinessUpdatedAt: now,
    lastPettedAt: null,
  }
}

export function App() {
  const [selectedMood, setSelectedMood] = useState<Mood>('normal')
  const [warming, setWarming] = useState(true)
  const [readyToHatch, setReadyToHatch] = useState(false)
  const [animated, setAnimated] = useState(true)

  const [demoNow, setDemoNow] = useState(0)
  const [needsState, setNeedsState] = useState<NeedsState>(() =>
    createInitialNeeds(0),
  )
  const [panelOpen, setPanelOpen] = useState(false)
  const [warmCooldownMs, setWarmCooldownMs] = useState(0)
  const [eggHatchedPreview, setEggHatchedPreview] = useState(false)
  const [dialogueStep, setDialogueStep] = useState(0)
  const [dialogue, setDialogue] = useState(
    '¡Buenas noches! ¿Qué quieres hacer con Charmander?',
  )

  const currentNeeds = getCurrentNeeds(needsState, demoNow)
  const previewMood = calculateMood(currentNeeds)
  const petCooldownMs = getPetCooldownRemainingMs(needsState, demoNow)
  const hasNextDialogue = dialogueStep < STEPPED_DIALOGUES.length - 1

  useEffect(() => {
    for (const species of SPECIES_LIST) {
      preloadSpeciesAssets(species.id, 1)
    }
  }, [])

  function handleCareAction(action: CareAction) {
    const nextState = applyCareAction(needsState, action, demoNow)
    if (nextState === needsState) {
      return
    }
    setNeedsState(nextState)
    setDialogue(CARE_DIALOGUES[action])
  }

  function applyNeedsPreset(values: Needs, message: string) {
    setNeedsState(createPresetNeeds(values, demoNow))
    setDialogue(message)
  }

  function handleResetCooldowns() {
    setDemoNow((current) => current + PET_COOLDOWN_MS)
    setWarmCooldownMs(0)
    setDialogue(
      'Enfriamientos reiniciados. Ya puedes volver a mimar o dar calor.',
    )
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 bg-slate-50 px-4 py-6 text-slate-900">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-emerald-700">
            EggPocket
          </h1>
          <p className="text-xs text-slate-600">
            Galería provisional · Fase 1 (componentes y sprites)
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
        aria-labelledby="components-heading"
        className="flex flex-col gap-3"
      >
        <div className="flex items-center justify-between gap-2">
          <h2
            id="components-heading"
            className="text-sm font-semibold text-slate-800"
          >
            Componentes de interfaz (1.7)
          </h2>
          <button
            type="button"
            onClick={handleResetCooldowns}
            className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 active:scale-95"
          >
            Reiniciar esperas
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() =>
              applyNeedsPreset(
                { satiety: 85, hygiene: 90, happiness: 80 },
                'Todas las necesidades están por encima de 70.',
              )
            }
            className="min-h-11 rounded-xl border border-emerald-200 bg-emerald-50 px-2 py-2 text-xs font-semibold text-emerald-800 active:scale-95"
          >
            Óptimo (&gt;70)
          </button>
          <button
            type="button"
            onClick={() =>
              applyNeedsPreset(
                { satiety: 60, hygiene: 42, happiness: 55 },
                'Higiene por debajo de 50: aparece el aviso suave.',
              )
            }
            className="min-h-11 rounded-xl border border-amber-200 bg-amber-50 px-2 py-2 text-xs font-semibold text-amber-900 active:scale-95"
          >
            Higiene &lt; 50
          </button>
          <button
            type="button"
            onClick={() =>
              applyNeedsPreset(
                { satiety: 20, hygiene: 18, happiness: 22 },
                '¡Charmander necesita cuidados urgentes!',
              )
            }
            className="min-h-11 rounded-xl border border-rose-200 bg-rose-50 px-2 py-2 text-xs font-semibold text-rose-800 active:scale-95"
          >
            Crítico (&lt;25)
          </button>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border-2 border-[#23263b] bg-[#31344f] p-3">
          <StatusPanel
            name="Charmander"
            level={1}
            needs={currentNeeds}
            open={panelOpen}
            onToggle={setPanelOpen}
            animated={animated}
          />

          <div className="flex justify-center rounded-xl bg-gradient-to-b from-[#1a2238] via-[#262b47] to-[#322940] py-3">
            <Creature
              species="charmander"
              stage={1}
              mood={previewMood}
              animated={animated}
              className="h-32 w-32"
            />
          </div>

          <DialogueBox>{dialogue}</DialogueBox>

          <CareActionBar
            needs={currentNeeds}
            petCooldownMs={petCooldownMs}
            onAction={handleCareAction}
          />

          <div className="flex flex-col gap-2 border-t border-slate-700 pt-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-200">
                Diálogo con pasos (flecha solo si avanza)
              </span>
              <button
                type="button"
                onClick={() => setDialogueStep(0)}
                className="min-h-11 rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-200 active:scale-95"
              >
                Repetir
              </button>
            </div>
            <DialogueBox
              animatedIndicator={animated && hasNextDialogue}
              onClick={
                hasNextDialogue
                  ? () => setDialogueStep((step) => step + 1)
                  : undefined
              }
            >
              {STEPPED_DIALOGUES[dialogueStep]}
            </DialogueBox>
          </div>

          <div className="flex flex-col gap-2 border-t border-slate-700 pt-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-200">
                Botones principales y huevo
              </span>
              <button
                type="button"
                onClick={() => setEggHatchedPreview((hatched) => !hatched)}
                className="min-h-11 rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-200 active:scale-95"
              >
                {eggHatchedPreview ? 'Estado: Eclosionado' : 'Estado: Huevo'}
              </button>
            </div>

            {eggHatchedPreview ? (
              <DialogueBox>
                ¡El huevo ha eclosionado! El botón «Dar calor» desaparece.
              </DialogueBox>
            ) : (
              <>
                {warmCooldownMs > 0 && (
                  <DialogueBox>
                    El fuego todavía está caliente. Espera a que se apague para
                    encenderlo.
                  </DialogueBox>
                )}
                <ActionButton
                  label="Dar calor"
                  icon="flame"
                  cooldownMs={warmCooldownMs}
                  onClick={() => setWarmCooldownMs(WARM_COOLDOWN_MS)}
                />
              </>
            )}

            <div className="grid grid-cols-2 gap-2">
              <ActionButton
                label="¡Me lo quedo!"
                onClick={() =>
                  setDialogue('¡Has elegido tu huevo! ¡Empieza la aventura!')
                }
              />
              <ActionButton label="Toca un huevo" disabled />
            </div>
          </div>
        </div>
      </section>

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
