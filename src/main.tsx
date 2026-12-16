import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './App.tsx'
import { Gallery } from './Gallery.tsx'
import { createLocalRepository } from './storage/localRepository.ts'

const showGallery = new URLSearchParams(window.location.search).has('galeria')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {showGallery ? (
      <Gallery />
    ) : (
      <App repository={createLocalRepository(window.localStorage)} />
    )}
  </StrictMode>,
)
