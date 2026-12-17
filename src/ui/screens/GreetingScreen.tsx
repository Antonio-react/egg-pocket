import { getGreetingMessage } from '../../game/greeting.ts'
import { calculateMood, getCurrentNeeds } from '../../game/needs.ts'
import type { Creature as CreatureData, Timestamp } from '../../game/types.ts'
import { DialogueBox } from '../components/index.ts'
import { Creature, Egg } from '../creatures/index.ts'
import { OAK_PANEL_CLASS, SCREEN_BACKGROUND_CLASS } from './metadata.ts'
import { OakScene } from './OakScene.tsx'

export interface GreetingScreenProps {
  playerName: string
  creature: CreatureData
  now: Timestamp
  onContinue: () => void
}

export function GreetingScreen({
  playerName,
  creature,
  now,
  onContinue,
}: GreetingScreenProps) {
  const mood = calculateMood(getCurrentNeeds(creature.needs, now))

  return (
    <main
      className={`mx-auto flex h-full w-full max-w-md flex-col ${SCREEN_BACKGROUND_CLASS}`}
    >
      <OakScene oakPosition="right">
        <div className="absolute bottom-[6%] left-[27%] flex aspect-square h-[36%] -translate-x-1/2 items-end justify-center">
          {creature.egg !== null ? (
            <Egg
              species={creature.speciesId}
              readyToHatch
              showCampfire={false}
              className="h-[70%] w-[70%]"
            />
          ) : (
            <Creature
              species={creature.speciesId}
              stage={creature.stage}
              mood={mood}
              className="h-full w-full"
            />
          )}
        </div>
      </OakScene>
      <div className={OAK_PANEL_CLASS}>
        <DialogueBox tapAnywhere onClick={onContinue}>
          {getGreetingMessage(playerName, creature, now)}
        </DialogueBox>
        <p className="font-pixel-body grid min-h-8 grow place-items-center text-[24px] text-[#c9cbe0]">
          Toca para seguir
        </p>
      </div>
    </main>
  )
}
