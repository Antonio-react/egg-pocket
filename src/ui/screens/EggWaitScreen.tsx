import type { SpeciesId, Timestamp } from '../../game/types.ts'
import { HabitatBackground } from '../backgrounds/index.ts'
import { DialogueBox } from '../components/index.ts'
import { Egg } from '../creatures/index.ts'
import { SCREEN_BACKGROUND_CLASS } from './metadata.ts'

export interface EggWaitScreenProps {
  species: SpeciesId
  now?: Timestamp
}

/**
 * Pantalla PROVISIONAL tras la despedida de Oak: el huevo sobre la fogata apagada, siempre de noche.
 * La sustituye la pantalla del huevo de la tarea 1.8 (#13), con «Dar calor» y la eclosión.
 */
export function EggWaitScreen({ species, now }: EggWaitScreenProps) {
  return (
    <main
      className={`mx-auto flex h-full w-full max-w-md flex-col ${SCREEN_BACKGROUND_CLASS}`}
    >
      <HabitatBackground
        species={species}
        timeOfDay="night"
        now={now}
        className="min-h-0 flex-1"
      >
        <div className="flex h-full items-end justify-center pb-[12%]">
          <Egg species={species} warming={false} showCampfire />
        </div>
      </HabitatBackground>
      <div className="p-4">
        <DialogueBox className="min-h-28" tapAnywhere>
          ¡Tu aventura está a punto de comenzar!
        </DialogueBox>
      </div>
    </main>
  )
}
