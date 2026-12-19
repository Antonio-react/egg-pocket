import { useState } from 'react'
import { getEggIntroMessages } from '../../game/eggIntro.ts'
import type { SpeciesId } from '../../game/types.ts'
import { DialogueBox, DialogueSlot } from '../components/index.ts'
import { Egg } from '../creatures/index.ts'
import { OAK_PANEL_CLASS, SCREEN_BACKGROUND_CLASS } from './metadata.ts'
import { OakScene } from './OakScene.tsx'

export interface EggIntroScreenProps {
  playerName: string
  species: SpeciesId
  onComplete: () => void
}

/** Oak entrega el huevo elegido y explica cómo cuidarlo. */
export function EggIntroScreen({
  playerName,
  species,
  onComplete,
}: EggIntroScreenProps) {
  const [step, setStep] = useState(0)

  const messages = getEggIntroMessages(playerName, species)
  const isLastStep = step === messages.length - 1

  function handleNext() {
    if (isLastStep) {
      onComplete()
    } else {
      setStep(step + 1)
    }
  }

  return (
    <main
      className={`mx-auto flex h-full w-full max-w-md flex-col ${SCREEN_BACKGROUND_CLASS}`}
    >
      <OakScene oakPosition="right">
        <div className="absolute bottom-[6%] left-[27%] flex aspect-square h-[36%] -translate-x-1/2 items-end justify-center">
          <Egg
            species={species}
            showCampfire={false}
            className="h-[70%] w-[70%]"
          />
        </div>
      </OakScene>
      <div className={OAK_PANEL_CLASS}>
        {/* El hueco mide lo que la frase más larga: Oak no se mueve al pasar de frase. */}
        <DialogueSlot reserve={messages}>
          <DialogueBox className="min-h-0!" tapAnywhere onClick={handleNext}>
            {messages[step]}
          </DialogueBox>
        </DialogueSlot>
        <p className="font-pixel-body grid min-h-8 grow place-items-center text-[24px] text-[#c9cbe0]">
          Toca para seguir
        </p>
      </div>
    </main>
  )
}
