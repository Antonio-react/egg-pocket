import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './App.tsx'
import {
  createOffsetRepository,
  getClockOffset,
  parseTestMoment,
  TEST_MOMENT_PARAM,
} from './dev/testClock.ts'
import { getSaveKey, getVersionKey } from './dev/testGame.ts'
import { TestPage } from './dev/TestPage.tsx'
import { Gallery } from './Gallery.tsx'
import { createLocalVersionStore } from './storage/appVersion.ts'
import { createLocalRepository } from './storage/localRepository.ts'

const query = new URLSearchParams(window.location.search)
const localRepository = createLocalRepository(
  window.localStorage,
  getSaveKey(query),
)
const versionStore = createLocalVersionStore(
  window.localStorage,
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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {query.has('galeria') ? (
      <Gallery />
    ) : query.has('pruebas') ? (
      <TestPage repository={repository} versionStore={versionStore} />
    ) : (
      <App repository={repository} versionStore={versionStore} />
    )}
  </StrictMode>,
)
