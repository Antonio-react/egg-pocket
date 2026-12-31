import { type ReactNode, useState } from 'react'
import type { PlayerAction } from '../../game/playerAction.ts'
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
  /** Lo que el jugador decide con Oak; `useGame` lo aplica y lo guarda. */
  onAction: (action: PlayerAction) => void
  /** El juego, que se enseña cuando Oak termina. */
  children: ReactNode
}

/** Encadena las pantallas de Oak y avisa de lo que el jugador decide en ellas. */
export function OakFlow({ save, now, onAction, children }: OakFlowProps) {
  const [screen, setScreen] = useState<StartScreen | 'eggIntro'>(() =>
    getStartScreen(save, now),
  )
  // Si en otra pestaña ya se ha puesto el nombre o elegido huevo, no se pregunta otra vez.
  const answeredOutside =
    (screen === 'welcome' && save.playerName !== null) ||
    (screen === 'chooseEgg' && save.creature !== null)
  if (answeredOutside) setScreen(getStartScreen(save, now))

  const playerName = save.playerName ?? ''

  function handleName(name: string) {
    onAction({ type: 'setName', name })
    setScreen('chooseEgg')
  }

  function handleEgg(species: SpeciesId) {
    onAction({ type: 'chooseEgg', species, creatureId: crypto.randomUUID() })
    setScreen('eggIntro')
  }

  function handleGreeted() {
    onAction({ type: 'greet' })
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
