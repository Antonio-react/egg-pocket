import { useState } from 'react'
import { normalizePlayerName } from '../../game/playerName.ts'
import { useVisibleHeight } from '../../hooks/useVisibleHeight.ts'
import { DialogueBox } from '../components/index.ts'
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
  const visibleHeight = useVisibleHeight()

  const isLastStep = step === MESSAGES.length - 1

  function handleSubmit() {
    onComplete(normalizePlayerName(name))
  }

  return (
    <div className="mx-auto h-dvh w-full max-w-md bg-[#31344f]">
      <main
        className="flex h-full flex-col"
        style={{ height: visibleHeight ?? undefined }}
      >
        <OakScene />
        <div className="flex flex-col gap-4 p-4">
          <DialogueBox
            className="min-h-28"
            tapAnywhere
            onClick={isLastStep ? undefined : () => setStep(step + 1)}
          >
            {MESSAGES[step]}
          </DialogueBox>
          {isLastStep ? (
            <PlayerNameForm
              value={name}
              onChange={setName}
              onSubmit={handleSubmit}
            />
          ) : (
            <p className="font-pixel-body grid h-19 place-items-center text-[24px] text-[#c9cbe0]">
              Toca para seguir
            </p>
          )}
        </div>
      </main>
    </div>
  )
}
