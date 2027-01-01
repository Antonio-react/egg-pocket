import { StrictMode } from 'react'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './App.tsx'
import {
  createOffsetRepository,
  getClockOffset,
  parseTestMoment,
  TEST_MOMENT_PARAM,
} from './dev/testClock.ts'
import { SKIP_INTRO_PARAM } from './dev/skipIntro.ts'
import { getSaveKey, getVersionKey } from './dev/testGame.ts'
import { createLocalVersionStore } from './storage/appVersion.ts'
import { getBrowserStorage } from './storage/browserStorage.ts'
import { createLocalRepository } from './storage/localRepository.ts'
import { registerServiceWorker } from './sw/register.ts'
import { getPreloadedUrls } from './ui/creatures/assets.ts'

const query = new URLSearchParams(window.location.search)
const localRepository = createLocalRepository(
  getBrowserStorage(),
  getSaveKey(query),
  window,
)
const versionStore = createLocalVersionStore(
  getBrowserStorage(),
  getVersionKey(query),
)
let repository = localRepository

// Solo dentro de la página de pruebas: el juego cree que es otro momento del día.
const testMoment = parseTestMoment(query.get(TEST_MOMENT_PARAM))
if (testMoment !== null) {
  const realNow = Date.now
  const offset = getClockOffset(testMoment, realNow())
  Date.now = () => realNow() + offset
  repository = createOffsetRepository(localRepository, offset)
}

const root = createRoot(document.getElementById('root')!)

function show(screen: ReactNode) {
  root.render(<StrictMode>{screen}</StrictMode>)
}

// La galería y la página de pruebas no son del juego: solo se bajan al abrirlas.
if (query.has('galeria')) {
  void import('./Gallery.tsx').then(({ Gallery }) => show(<Gallery />))
} else if (query.has('pruebas')) {
  void import('./dev/TestPage.tsx').then(({ TestPage }) =>
    show(<TestPage repository={repository} versionStore={versionStore} />),
  )
} else {
  if (!query.has('partida-de-pruebas')) {
    registerServiceWorker({ getPreloadedUrls })
  }
  show(
    <App
      repository={repository}
      versionStore={versionStore}
      skipIntro={query.has(SKIP_INTRO_PARAM)}
    />,
  )
}
