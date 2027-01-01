import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.tsx'
import { applyFontSize } from './lib/fontSize'
import { loadSettings } from './lib/storage'

applyFontSize(loadSettings().fontSize)

registerSW({ immediate: true })
// clips re-recorded on 2026-12-13 kept their file names: drop the cache that still holds the old readings
if ('caches' in window) for (const old of ['ja-audio', 'ja-audio-v2', 'ja-audio-v3', 'de-audio', 'de-audio-v2']) void caches.delete(old).catch(() => {})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
