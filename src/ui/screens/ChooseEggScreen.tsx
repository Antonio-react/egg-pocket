import { useState } from 'react'
import { getEggChoiceMessage } from '../../game/eggChoice.ts'
import type { SpeciesId } from '../../game/types.ts'
import { ActionButton, DialogueBox } from '../components/index.ts'
import { EggPicker } from './EggPicker.tsx'
import { OAK_DIALOGUE_CLASS, SCREEN_BACKGROUND_CLASS } from './metadata.ts'
import { OakScene } from './OakScene.tsx'

export interface ChooseEggScreenProps {
  playerName: string
  onChoose: (species: SpeciesId) => void
}

/** Elección de inicial: se toca un huevo y se confirma con «¡Te elijo a ti!». */
export function ChooseEggScreen({
  playerName,
  onChoose,
}: ChooseEggScreenProps) {
  const [selected, setSelected] = useState<SpeciesId | null>(null)

  function handleConfirm() {
    if (selected !== null) {
      onChoose(selected)
    }
  }

  return (
    <main
      className={`mx-auto flex h-full w-full max-w-md flex-col ${SCREEN_BACKGROUND_CLASS}`}
    >
      <div className="relative flex min-h-0 flex-1 flex-col @container-size">
        <OakScene oakPosition="back" />
        <div className="pointer-events-none absolute inset-x-2 bottom-[4%] z-10">
          <EggPicker selected={selected} onSelect={setSelected} />
        </div>
      </div>
      <div className="flex flex-col gap-4 p-4">
        <DialogueBox className={OAK_DIALOGUE_CLASS} tapAnywhere>
          {getEggChoiceMessage(playerName, selected)}
        </DialogueBox>
        <ActionButton
          label={selected === null ? 'Toca un huevo' : '¡Te elijo a ti!'}
          disabled={selected === null}
          onClick={handleConfirm}
          className="relative z-10"
        />
      </div>
    </main>
  )
}
