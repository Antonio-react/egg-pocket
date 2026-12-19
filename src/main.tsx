import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './App.tsx'
import { TestPage } from './dev/TestPage.tsx'
import { Gallery } from './Gallery.tsx'
import { createLocalRepository } from './storage/localRepository.ts'

const query = new URLSearchParams(window.location.search)
const repository = createLocalRepository(window.localStorage)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {query.has('galeria') ? (
      <Gallery />
    ) : query.has('pruebas') ? (
      <TestPage repository={repository} />
    ) : (
      <App repository={repository} />
    )}
  </StrictMode>,
)
