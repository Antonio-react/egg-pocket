import { SPECIES_LIST } from '../../game/data/species.ts'
import type { SpeciesId } from '../../game/types.ts'
import { Egg } from '../creatures/index.ts'

export interface EggPickerProps {
  selected: SpeciesId | null
  onSelect: (species: SpeciesId) => void
}

/** Fila con los tres huevos para elegir. El elegido sube y los otros se oscurecen. */
export function EggPicker({ selected, onSelect }: EggPickerProps) {
  return (
    <div className="grid grid-cols-3 gap-1">
      {SPECIES_LIST.map((species) => {
        const isSelected = species.id === selected
        const isDimmed = selected !== null && !isSelected

        // El huevo elegido no recibe toques: así, tocarlo completa la frase de Oak.
        return (
          <button
            key={species.id}
            type="button"
            aria-label={`Huevo de ${species.name}`}
            aria-pressed={isSelected}
            onClick={() => onSelect(species.id)}
            className={`font-pixel-body flex cursor-pointer flex-col items-center text-[24px] leading-none text-white transition [text-shadow:2px_2px_#23363a] focus-visible:outline-2 focus-visible:outline-amber-500 motion-reduce:transition-none ${
              isSelected ? '-translate-y-3' : 'pointer-events-auto'
            }`}
          >
            <span
              aria-hidden="true"
              className={`border-x-8 border-t-11 border-x-transparent border-t-[#d9453d] ${
                isSelected ? '' : 'invisible'
              }`}
            />
            <span className={isDimmed ? 'brightness-75' : ''}>
              <Egg
                species={species.id}
                showCampfire={false}
                animated={isSelected}
                className="h-[26cqh] w-full"
              />
            </span>
            {species.name}
          </button>
        )
      })}
    </div>
  )
}
