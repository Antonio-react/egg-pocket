import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { test as base } from '@playwright/test'

/** Lo que el iPhone reserva arriba (la hora) y abajo (la raya), en px. */
export interface SafeArea {
  top: number
  bottom: number
}

export interface InstalledAppOptions {
  /** `null` en Android: allí el juego empieza ya debajo de la hora. */
  safeArea: SafeArea | null
}

/**
 * El CSS como lo aplica el móvil con la app instalada. Los navegadores de prueba no
 * saben imitarla, así que se cambian las condiciones que solo cumple el móvil.
 */
function getInstalledCss(css: string, safeArea: SafeArea | null): string {
  const changes = [['(display-mode:standalone)', '(min-width:0)']]
  if (safeArea !== null) {
    changes.push(
      ['(-webkit-touch-callout:none)', '(color:red)'],
      ['env(safe-area-inset-top)', `${safeArea.top}px`],
      ['env(safe-area-inset-bottom)', `${safeArea.bottom}px`],
    )
  }

  let installed = css
  for (const [from, to] of changes) {
    // Si el CSS cambia y ya no está, la prueba no valdría: mejor que falle.
    if (!css.includes(from)) {
      throw new Error(`El CSS compilado ya no tiene «${from}»`)
    }
    installed = installed.replaceAll(from, to)
  }
  if (safeArea === null) return installed

  // En el iPhone, los `fixed` acaban antes que la pantalla y `100vh` la mide entera (#110).
  return `${installed}#root{position:absolute;inset:0 0 auto;height:calc(100vh - ${safeArea.top}px);transform:translateZ(0)}`
}

/** Abre el juego compilado (`dist/`) como si estuviera instalado en el móvil. */
export const test = base.extend<InstalledAppOptions>({
  safeArea: [null, { option: true }],

  context: async ({ context, safeArea }, runTest) => {
    await context.route('**/*', (route) => {
      const { pathname } = new URL(route.request().url())
      const file = path.join('dist', pathname === '/' ? 'index.html' : pathname)
      if (!existsSync(file)) return route.fulfill({ status: 404 })
      if (!file.endsWith('.css')) return route.fulfill({ path: file })
      return route.fulfill({
        contentType: 'text/css',
        body: getInstalledCss(readFileSync(file, 'utf8'), safeArea),
      })
    })
    await runTest(context)
  },
})
