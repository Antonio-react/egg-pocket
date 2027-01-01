/**
 * Galería PROVISIONAL para revisar los componentes de las tareas 1.6 (#11), 1.7 (#12) y #65
 * en la URL de previsualización. Se abre con `/?galeria`, aparte del juego.
 */
import { useEffect, useState } from 'react'
import { getSpecies, SPECIES_LIST } from './game/data/species.ts'
import { WARM_COOLDOWN_MS } from './game/egg.ts'
import { MOON_PHASES, getMoonPhaseById } from './game/moon.ts'
import {
  applyCareAction,
  calculateMood,
  createInitialNeeds,
  getCurrentNeeds,
  getPetCooldownRemainingMs,
  PET_COOLDOWN_MS,
} from './game/needs.ts'
import type {
  CareAction,
  MoonPhaseId,
  Mood,
  Needs,
  NeedsState,
  SpeciesId,
  Stage,
  TimeOfDay,
} from './game/types.ts'
import { HabitatBackground, Moon } from './ui/backgrounds/index.ts'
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

interface MoodPreset {
  readonly id: string
  readonly label: string
  readonly mood: Mood
}

const MOOD_PRESETS: ReadonlyArray<MoodPreset> = [
  {
    id: 'happy',
    label: 'Contenta',
    mood: {
      base: 'happy',
      dirty: false,
      hungry: false,
      unhappy: false,
      sleeping: false,
      peeking: false,
    },
  },
  {
    id: 'normal',
    label: 'Normal',
    mood: {
      base: 'normal',
      dirty: false,
      hungry: false,
      unhappy: false,
      sleeping: false,
      peeking: false,
    },
  },
  {
    id: 'sad',
    label: 'Triste',
    mood: {
      base: 'sad',
      dirty: false,
      hungry: false,
      unhappy: true,
      sleeping: false,
      peeking: false,
    },
  },
  {
    id: 'hungry',
    label: 'Hambre',
    mood: {
      base: 'sad',
      dirty: false,
      hungry: true,
      unhappy: false,
      sleeping: false,
      peeking: false,
    },
  },
  {
    id: 'hungry-dirty',
    label: 'Hambre y sucia',
    mood: {
      base: 'sad',
      dirty: true,
      hungry: true,
      unhappy: false,
      sleeping: false,
      peeking: false,
    },
  },
  {
    id: 'dirty',
    label: 'Sucia',
    mood: {
      base: 'normal',
      dirty: true,
      hungry: false,
      unhappy: false,
      sleeping: false,
      peeking: false,
    },
  },
  {
    id: 'sad-dirty',
    label: 'Triste y sucia',
    mood: {
      base: 'sad',
      dirty: true,
      hungry: true,
      unhappy: true,
      sleeping: false,
      peeking: false,
    },
  },
  {
    id: 'sleeping',
    label: 'Dormida',
    mood: {
      base: 'normal',
      dirty: false,
      hungry: false,
      unhappy: false,
      sleeping: true,
      peeking: false,
    },
  },
  {
    id: 'sleeping-dirty',
    label: 'Dormida y sucia',
    mood: {
      base: 'sad',
      dirty: true,
      hungry: true,
      unhappy: false,
      sleeping: true,
      peeking: false,
    },
  },
  {
    id: 'peeking',
    label: 'Un ojo abierto',
    mood: {
      base: 'normal',
      dirty: false,
      hungry: false,
      unhappy: false,
      sleeping: true,
      peeking: true,
    },
  },
  {
    id: 'peeking-dirty',
    label: 'Ojo y sucia',
    mood: {
      base: 'normal',
      dirty: true,
      hungry: false,
      unhappy: false,
      sleeping: true,
      peeking: true,
    },
  },
]

const TIME_OPTIONS: ReadonlyArray<{ id: TimeOfDay; label: string }> = [
  { id: 'day', label: 'Día' },
  { id: 'afternoon', label: 'Tarde' },
  { id: 'night', label: 'Noche' },
]

const CARE_DIALOGUES: Readonly<Record<CareAction, string>> = {
  feed: '¡Le has dado de comer! Saciedad +30.',
  clean: '¡Está reluciente! Higiene al 100.',
  pet: '¡Qué mimo tan bueno! Felicidad +24.',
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

export function Gallery() {
  const [bgSpecies, setBgSpecies] = useState<SpeciesId>('charmander')
  const [bgTimeOfDay, setBgTimeOfDay] = useState<TimeOfDay>('night')
  const [bgMoonId, setBgMoonId] = useState<MoonPhaseId>('waxing-gibbous')
  const [bgPanelOpen, setBgPanelOpen] = useState(false)

  const [selectedPresetId, setSelectedPresetId] = useState<string>('happy')
  const [creatureStagePreview, setCreatureStagePreview] = useState<Stage>(1)
  const [creatureNightPreview, setCreatureNightPreview] = useState(false)
  const [creatureEggshellPreview, setCreatureEggshellPreview] = useState(false)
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

  const selectedMood =
    MOOD_PRESETS.find((preset) => preset.id === selectedPresetId)?.mood ??
    MOOD_PRESETS[0].mood

  const currentNeeds = getCurrentNeeds(needsState, demoNow)
  const previewMood = calculateMood(currentNeeds)
  const petCooldownMs = getPetCooldownRemainingMs(needsState, demoNow)
  const hasNextDialogue = dialogueStep < STEPPED_DIALOGUES.length - 1

  useEffect(() => {
    for (const species of SPECIES_LIST) {
      preloadSpeciesAssets(species.id, 1)
    }
    preloadSpeciesAssets('bulbasaur', 2)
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
            Galería provisional · Fase 1 (fondos, luna, sprites y componentes)
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAnimated((current) => !current)}
          className="min-h-11 shrink-0 whitespace-nowrap rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs active:scale-95"
        >
          {animated ? 'Animación: Sí' : 'Animación: No'}
        </button>
      </header>

      <section
        aria-labelledby="habitats-heading"
        className="flex flex-col gap-3"
      >
        <h2
          id="habitats-heading"
          className="text-sm font-semibold text-slate-800"
        >
          Paisajes día, tarde y noche + luna (#65)
        </h2>

        <div className="grid grid-cols-3 gap-2">
          {SPECIES_LIST.map((species) => (
            <button
              key={species.id}
              type="button"
              onClick={() => setBgSpecies(species.id)}
              className={`min-h-11 rounded-xl px-2 py-2 text-xs font-semibold transition ${
                bgSpecies === species.id
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700'
              }`}
            >
              {species.name}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2">
          {TIME_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setBgTimeOfDay(option.id)}
              className={`min-h-11 rounded-xl px-2 py-2 text-xs font-semibold transition ${
                bgTimeOfDay === option.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        {/* De borde a borde, como en el juego: así el panel se ve con el ancho real del móvil */}
        <div className="-mx-4 overflow-hidden bg-[#2b2b2e]">
          <HabitatBackground
            species={bgSpecies}
            timeOfDay={bgTimeOfDay}
            moonPhase={getMoonPhaseById(bgMoonId)}
            animated={animated}
            className="h-[460px] w-full"
          >
            <div className="flex h-full flex-col justify-between p-3">
              <div>
                <StatusPanel
                  name={getSpecies(bgSpecies).name}
                  level={1}
                  needs={currentNeeds}
                  open={bgPanelOpen}
                  onToggle={setBgPanelOpen}
                  animated={animated}
                />
              </div>

              <div className="flex justify-center pb-[10%]">
                <Creature
                  species={bgSpecies}
                  stage={creatureStagePreview}
                  mood={selectedMood}
                  timeOfDay={bgTimeOfDay}
                  animated={animated}
                  className={
                    creatureStagePreview === 2 &&
                    (bgSpecies === 'bulbasaur' ||
                      bgSpecies === 'charmander' ||
                      bgSpecies === 'squirtle')
                      ? 'h-44 w-44'
                      : 'h-36 w-36'
                  }
                />
              </div>
            </div>
          </HabitatBackground>
        </div>

        <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-[#1a2146] p-3 text-white">
          <span className="text-xs font-semibold text-slate-200">
            Fases de la luna (pulsa una para probarla en el cielo nocturno)
          </span>
          <div className="grid grid-cols-4 gap-2">
            {MOON_PHASES.map((meta) => {
              const phase = getMoonPhaseById(meta.id)
              const active = bgMoonId === meta.id
              return (
                <button
                  key={meta.id}
                  type="button"
                  onClick={() => setBgMoonId(meta.id)}
                  className={`flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl p-1.5 text-center transition ${
                    active
                      ? 'bg-white/15 ring-1 ring-amber-200'
                      : 'hover:bg-white/5'
                  }`}
                >
                  <Moon phase={phase} className="h-9 w-9" />
                  <span className="text-[10px] leading-tight text-slate-200">
                    {meta.label}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      <section aria-labelledby="eggs-heading" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="eggs-heading"
            className="text-sm font-semibold text-slate-800"
          >
            Huevo de noche y fogata por capas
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

        <div className="overflow-hidden rounded-2xl border-2 border-[#23263b]">
          <HabitatBackground
            species={bgSpecies}
            timeOfDay="night"
            moonPhase={getMoonPhaseById(bgMoonId)}
            animated={animated}
            className="h-72 w-full"
          >
            <div className="flex h-full items-end justify-center pb-[10%]">
              <Egg
                species={bgSpecies}
                warming={warming}
                readyToHatch={readyToHatch}
                animated={animated}
                showCampfire
              />
            </div>
          </HabitatBackground>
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

      <section
        aria-labelledby="creatures-heading"
        className="flex flex-col gap-3"
      >
        <div className="flex items-center justify-between gap-2">
          <h2
            id="creatures-heading"
            className="text-sm font-semibold text-slate-800"
          >
            Criaturas y estados combinados (11 poses × 3)
          </h2>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() =>
                setCreatureStagePreview((current) => (current === 1 ? 2 : 1))
              }
              className={`min-h-11 rounded-xl px-2.5 py-1.5 text-xs font-semibold ${
                creatureStagePreview === 2
                  ? 'bg-emerald-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700'
              }`}
            >
              {creatureStagePreview === 2 ? 'Fase: Juvenil' : 'Fase: Bebé'}
            </button>
            <button
              type="button"
              onClick={() => setCreatureEggshellPreview((current) => !current)}
              className={`min-h-11 rounded-xl px-2.5 py-1.5 text-xs font-semibold ${
                creatureEggshellPreview
                  ? 'bg-amber-500 text-white'
                  : 'border border-slate-200 bg-white text-slate-700'
              }`}
            >
              {creatureEggshellPreview ? 'Cáscara: Sí' : 'Cáscara: No'}
            </button>
            <button
              type="button"
              onClick={() => setCreatureNightPreview((current) => !current)}
              className={`min-h-11 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                creatureNightPreview
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700'
              }`}
            >
              {creatureNightPreview ? 'Luz: Noche' : 'Luz: Día'}
            </button>
          </div>
        </div>

        <div
          role="group"
          aria-label="Seleccionar estado de ánimo"
          className="grid grid-cols-2 gap-2 sm:grid-cols-3"
        >
          {MOOD_PRESETS.map((preset) => {
            const active = selectedPresetId === preset.id
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setSelectedPresetId(preset.id)}
                className={`min-h-11 rounded-xl px-2 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-700'
                }`}
              >
                {preset.label}
              </button>
            )
          })}
        </div>

        <div className="grid grid-cols-3 gap-2">
          {SPECIES_LIST.map((species) => (
            <article
              key={species.id}
              className={`flex flex-col items-center rounded-2xl border px-2 pt-5 pb-2 shadow-xs ${
                creatureNightPreview
                  ? 'border-indigo-900 bg-[#141a3a] text-white'
                  : 'border-slate-200 bg-white text-slate-800'
              }`}
            >
              <Creature
                species={species.id}
                stage={creatureStagePreview}
                mood={selectedMood}
                timeOfDay={creatureNightPreview ? 'night' : 'day'}
                animated={animated}
                eggshell={creatureEggshellPreview}
                className="h-28 w-28"
              />
              <span className="mt-1 text-xs font-semibold">
                {creatureStagePreview === 2 &&
                (species.id === 'bulbasaur' ||
                  species.id === 'charmander' ||
                  species.id === 'squirtle')
                  ? getSpecies(species.id).stages[2].name
                  : species.name}
              </span>
            </article>
          ))}
        </div>

        <details className="rounded-2xl border border-slate-200 bg-white p-3">
          <summary className="flex min-h-11 cursor-pointer items-center text-xs font-semibold text-slate-700">
            Ver todos los estados combinados (3 × 11)
          </summary>
          <div className="mt-3 flex flex-col gap-3">
            {SPECIES_LIST.map((species) => (
              <div key={species.id} className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-slate-700">
                  {species.name}
                </span>
                <div className="grid grid-cols-5 gap-1">
                  {MOOD_PRESETS.map((preset) => (
                    <div
                      key={preset.id}
                      className="flex flex-col items-center rounded-lg bg-slate-50 px-1 pt-3 pb-1 text-center"
                    >
                      <Creature
                        species={species.id}
                        stage={1}
                        mood={preset.mood}
                        animated={animated}
                        className="h-14 w-14"
                      />
                      <span className="text-[9px] leading-tight text-slate-500">
                        {preset.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </details>
      </section>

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

        <div className="flex flex-col gap-3 rounded-2xl border-2 border-[#23263b] bg-[#2b2b2e] p-3">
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
              timeOfDay="night"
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
                    El fuego sigue caliente. Espera a que se apague para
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
                label="¡Te elijo a ti!"
                onClick={() =>
                  setDialogue('¡Has elegido tu huevo! ¡Empieza la aventura!')
                }
              />
              <ActionButton label="Toca un huevo" disabled />
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
