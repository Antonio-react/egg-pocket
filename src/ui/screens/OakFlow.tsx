import { type ReactNode, useState } from 'react'
import { createCreature } from '../../game/creature.ts'
import { getStartScreen } from '../../game/startScreen.ts'
import type { StartScreen } from '../../game/startScreen.ts'
import type { SaveData, SpeciesId, Timestamp } from '../../game/types.ts'
import { ChooseEggScreen } from './ChooseEggScreen.tsx'
import { EggIntroScreen } from './EggIntroScreen.tsx'
import { GreetingScreen } from './GreetingScreen.tsx'
import { ScreenFade } from './ScreenFade.tsx'
import { WelcomeScreen } from './WelcomeScreen.tsx'

export interface OakFlowProps {
  save: SaveData
  now: Timestamp
  onSave: (save: SaveData) => void
  /** El juego, que se enseña cuando Oak termina. */
  children: ReactNode
}

/** Encadena las pantallas de Oak y guarda lo que el jugador decide en ellas. */
export function OakFlow({ save, now, onSave, children }: OakFlowProps) {
  const [screen, setScreen] = useState<StartScreen | 'eggIntro'>(() =>
    getStartScreen(save, now),
  )
  const playerName = save.playerName ?? ''

  function handleName(name: string) {
    onSave({ ...save, playerName: name })
    setScreen('chooseEgg')
  }

  function handleEgg(species: SpeciesId) {
    const chosenAt = Date.now()
    onSave({
      ...save,
      creature: createCreature(crypto.randomUUID(), species, chosenAt),
      lastVisitAt: chosenAt,
    })
    setScreen('eggIntro')
  }

  function handleGreeted() {
    onSave({ ...save, lastVisitAt: Date.now() })
    setScreen('game')
  }

  function renderScreen(): ReactNode {
    if (screen === 'welcome') {
      return <WelcomeScreen onComplete={handleName} />
    }

    if (screen === 'chooseEgg') {
      return <ChooseEggScreen playerName={playerName} onChoose={handleEgg} />
    }

    if (screen === 'eggIntro' && save.creature !== null) {
      return (
        <EggIntroScreen
          playerName={playerName}
          species={save.creature.speciesId}
          onComplete={() => setScreen('game')}
        />
      )
    }

    if (screen === 'greeting' && save.creature !== null) {
      return (
        <GreetingScreen
          playerName={playerName}
          creature={save.creature}
          now={now}
          onContinue={handleGreeted}
        />
      )
    }

    return children
  }

  // Entre las pantallas de Oak no hay fundido (es la misma escena); al irse Oak, sí.
  return (
    <ScreenFade screenKey={screen === 'game' ? 'game' : 'oak'}>
      {renderScreen()}
    </ScreenFade>
  )
}
