/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { computeAppVersion } from './build/appVersion.ts'
import { serviceWorkerPlugin } from './build/serviceWorkerPlugin.ts'

const appVersion = computeAppVersion(process.cwd())

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), serviceWorkerPlugin(appVersion)],
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
  },
  test: {
    // Los tests leen index.css como texto (?raw) para comprobar las animaciones.
    css: { include: [/index\.css/] },
  },
})
