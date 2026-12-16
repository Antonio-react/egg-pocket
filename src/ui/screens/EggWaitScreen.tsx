import type { SpeciesId } from '../../game/types.ts'
import { DialogueBox } from '../components/index.ts'
import { Campfire, Egg } from '../creatures/index.ts'

/** Posición de cada estrella, en porcentaje del cielo. */
const STARS: ReadonlyArray<{ left: number; top: number }> = [
  { left: 8, top: 12 },
  { left: 18, top: 34 },
  { left: 27, top: 7 },
  { left: 38, top: 22 },
  { left: 49, top: 11 },
  { left: 57, top: 32 },
  { left: 66, top: 5 },
  { left: 74, top: 20 },
  { left: 86, top: 9 },
  { left: 92, top: 30 },
]

export interface EggWaitScreenProps {
  species: SpeciesId
}

/**
 * Pantalla PROVISIONAL tras la despedida de Oak: el huevo sobre la fogata apagada.
 * La sustituye la pantalla del huevo de la tarea 1.8 (#13), con «Dar calor» y la eclosión.
 */
export function EggWaitScreen({ species }: EggWaitScreenProps) {
  return (
    <main className="mx-auto flex h-full w-full max-w-md flex-col bg-[#31344f]">
      <div className="relative min-h-0 flex-1 overflow-hidden bg-[linear-gradient(#101c46,#3a3f70_70%,#23233f_70%,#1d1c38)] @container-size">
        {STARS.map(({ left, top }) => (
          <span
            key={left}
            aria-hidden="true"
            className="absolute size-1 rounded-full bg-[#fdf6dc]"
            style={{ left: `${left}%`, top: `${top}%` }}
          />
        ))}
        <div className="absolute bottom-0 left-1/2 aspect-[375/489] w-[min(100cqw,76.7cqh)] -translate-x-1/2">
          <Campfire
            lit={false}
            className="absolute! bottom-[5%] left-1/2 aspect-square h-[29%] -translate-x-1/2"
          />
          <div className="absolute bottom-[17%] left-1/2 aspect-square h-[32%] -translate-x-1/2">
            <Egg
              species={species}
              showCampfire={false}
              className="h-full w-full"
            />
          </div>
        </div>
      </div>
      <div className="p-4">
        <DialogueBox className="min-h-28" tapAnywhere>
          ¡Tu aventura está a punto de comenzar!
        </DialogueBox>
      </div>
    </main>
  )
}
