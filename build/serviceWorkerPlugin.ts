import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { build } from 'vite'
import type { Plugin } from 'vite'

const DEV_CHUNK_PATTERN = /^assets\/(?:TestPage|Gallery)-/
const INTRO_IMAGE_PATTERN = /^assets\/intro-.*\.webp$/

function sortUnique(urls: Iterable<string>): string[] {
  return [...new Set(urls)].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
}

/**
 * Extrae las URLs mínimas que el service worker precachea al instalarse:
 * la página principal, el manifest, los JS/CSS/fuentes referenciados en
 * `index.html` y los dibujos de la intro (nunca música ni especies).
 */
export function extractShellUrls(
  indexHtml: string,
  bundleFileNames: readonly string[],
): string[] {
  const urls = new Set<string>(['/', '/manifest.webmanifest'])

  for (const match of indexHtml.matchAll(
    /<(?:script|link)\b[^>]*(?:src|href)="(\/assets\/[^"]+)"/g,
  )) {
    urls.add(match[1])
  }

  for (const fileName of bundleFileNames) {
    if (INTRO_IMAGE_PATTERN.test(fileName)) {
      urls.add(`/${fileName}`)
    }
  }

  return sortUnique(urls)
}

/**
 * Lista todos los `/assets/*` pertenecientes al juego real en este build
 * (excluye los chunks de la galería y la página de pruebas).
 */
export function extractValidAssetUrls(
  bundleFileNames: readonly string[],
): string[] {
  return sortUnique(
    bundleFileNames
      .filter(
        (fileName) =>
          fileName.startsWith('assets/') && !DEV_CHUNK_PATTERN.test(fileName),
      )
      .map((fileName) => `/${fileName}`),
  )
}

/**
 * Versión de la copia guardada. Lleva también un resumen de `index.html`, porque la
 * versión del juego no cambia si solo se toca `src/dev/`, pero sus archivos sí. Sin
 * esto, la copia nueva se escribiría encima de la que se está usando.
 */
export function getShellVersion(appVersion: string, indexHtml: string): string {
  const hash = createHash('sha256').update(indexHtml).digest('hex').slice(0, 8)
  return `${appVersion}-${hash}`
}

/**
 * Plugin de build que genera `dist/sw.js` en formato IIFE autocontenido
 * con la versión y las listas exactas de archivos del bundle actual.
 */
export function serviceWorkerPlugin(appVersion: string): Plugin {
  let rootDir = process.cwd()
  let outDir = 'dist'
  let bundleFileNames: string[] = []

  return {
    name: 'egg-pocket-service-worker',
    apply: 'build',
    configResolved(config) {
      rootDir = config.root
      outDir = config.build.outDir
    },
    generateBundle(_options, bundle) {
      bundleFileNames = Object.keys(bundle)
    },
    async closeBundle() {
      const resolvedOutDir = path.resolve(rootDir, outDir)
      // Se lee `index.html` aquí porque Vite puede emitirlo después de nuestro `generateBundle`.
      const indexHtml = readFileSync(
        path.join(resolvedOutDir, 'index.html'),
        'utf8',
      )
      const shellUrls = extractShellUrls(indexHtml, bundleFileNames)
      const validAssetUrls = extractValidAssetUrls(bundleFileNames)

      await build({
        configFile: false,
        logLevel: 'silent',
        define: {
          __SW_SHELL_VERSION__: JSON.stringify(
            getShellVersion(appVersion, indexHtml),
          ),
          __SW_SHELL_URLS__: JSON.stringify(shellUrls),
          __SW_VALID_ASSET_URLS__: JSON.stringify(validAssetUrls),
        },
        build: {
          outDir: resolvedOutDir,
          emptyOutDir: false,
          copyPublicDir: false,
          lib: {
            entry: path.resolve(rootDir, 'src/sw/sw.ts'),
            formats: ['iife'],
            name: 'EggPocketSW',
            fileName: () => 'sw.js',
          },
        },
      })
    },
  }
}
