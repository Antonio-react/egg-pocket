import { useState } from 'react'
import { normalizePlayerName } from '../../game/playerName.ts'
import { DialogueBox, DialogueSlot } from '../components/index.ts'
import {
  BOTTOM_BAR_CLASS,
  OAK_PANEL_CLASS,
  SCREEN_BACKGROUND_CLASS,
} from './metadata.ts'
import { OakScene } from './OakScene.tsx'
import { PlayerNameForm } from './PlayerNameForm.tsx'

const MESSAGES: readonly string[] = [
  '¡Hola! ¡Este es el mundo de Pokémon! Soy Oak, el Profesor Pokémon.',
  'He encontrado unos huevos muy especiales. Necesitan a alguien que los cuide.',
  'Pero antes, cuéntame algo de ti. ¿Cómo te llamas?',
]

export interface WelcomeScreenProps {
  onComplete: (playerName: string) => void
}

/** Bienvenida: Oak se presenta, cuenta lo de los huevos y pregunta el nombre. */
export function WelcomeScreen({ onComplete }: WelcomeScreenProps) {
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')

  const isLastStep = step === MESSAGES.length - 1

  function handleSubmit() {
    onComplete(normalizePlayerName(name))
  }

  return (
    <main
      className={`mx-auto flex h-full w-full max-w-md flex-col ${SCREEN_BACKGROUND_CLASS}`}
    >
      <OakScene />
      <div
        className={
          isLastStep
            ? `flex flex-col gap-4 ${BOTTOM_BAR_CLASS}`
            : OAK_PANEL_CLASS
        }
      >
        {/* El hueco mide lo que la frase más larga: «Toca para seguir» no se mueve. */}
        <DialogueSlot reserve={isLastStep ? [] : MESSAGES.slice(0, -1)}>
          <DialogueBox
            className="min-h-0!"
            tapAnywhere
            onClick={isLastStep ? undefined : () => setStep(step + 1)}
          >
            {MESSAGES[step]}
          </DialogueBox>
        </DialogueSlot>
        {isLastStep ? (
          <PlayerNameForm
            value={name}
            onChange={setName}
            onSubmit={handleSubmit}
          />
        ) : (
          <p className="font-pixel-body grid min-h-8 grow place-items-center text-[24px] text-[#c9cbe0]">
            Toca para seguir
          </p>
        )}
      </div>
    </main>
  )
}
