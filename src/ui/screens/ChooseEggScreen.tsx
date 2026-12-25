import { useState } from 'react'
import { SPECIES_LIST } from '../../game/data/species.ts'
import { getEggChoiceMessage } from '../../game/eggChoice.ts'
import type { SpeciesId } from '../../game/types.ts'
import { ActionButton, DialogueBox, DialogueSlot } from '../components/index.ts'
import { EggPicker } from './EggPicker.tsx'
import { BOTTOM_BAR_CLASS, SCREEN_BACKGROUND_CLASS } from './metadata.ts'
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
  const allMessages = [null, ...SPECIES_LIST.map((species) => species.id)].map(
    (id) => getEggChoiceMessage(playerName, id),
  )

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
      <div className={`flex flex-col gap-4 ${BOTTOM_BAR_CLASS}`}>
        {/* El hueco mide lo que la frase más larga: el botón no se mueve al elegir. */}
        <DialogueSlot reserve={allMessages}>
          <DialogueBox className="min-h-0!" tapAnywhere>
            {getEggChoiceMessage(playerName, selected)}
          </DialogueBox>
        </DialogueSlot>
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
