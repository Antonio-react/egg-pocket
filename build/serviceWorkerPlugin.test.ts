import { describe, expect, it } from 'vitest'
import {
  extractShellUrls,
  extractValidAssetUrls,
  getShellVersion,
} from './serviceWorkerPlugin.ts'

const SAMPLE_HTML = `<!doctype html>
<html lang="es">
  <head>
    <link rel="preload" href="/assets/PressStart2P-Regular-aaa.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="preload" href="/assets/VT323-Regular-bbb.woff2" as="font" type="font/woff2" crossorigin />
    <script type="module" crossorigin src="/assets/index-ccc.js"></script>
    <link rel="stylesheet" crossorigin href="/assets/index-ddd.css">
  </head>
  <body><div id="root"></div></body>
</html>`

const SAMPLE_FILES = [
  'index.html',
  'manifest.webmanifest',
  'assets/index-ccc.js',
  'assets/index-ddd.css',
  'assets/PressStart2P-Regular-aaa.woff2',
  'assets/VT323-Regular-bbb.woff2',
  'assets/intro-eyes-111.webp',
  'assets/intro-inside-222.webp',
  'assets/intro-shell-bottom-333.webp',
  'assets/intro-shell-top-444.webp',
  'assets/intro-music-555.m4a',
  'assets/charmander-normal-666.webp',
  'assets/bulbasaur-normal-777.webp',
  'assets/Gallery-888.js',
  'assets/TestPage-999.js',
]

describe('extractShellUrls', () => {
  it('incluye solo el shell básico, las fuentes y los dibujos de la intro', () => {
    expect(extractShellUrls(SAMPLE_HTML, SAMPLE_FILES)).toEqual([
      '/',
      '/assets/PressStart2P-Regular-aaa.woff2',
      '/assets/VT323-Regular-bbb.woff2',
      '/assets/index-ccc.js',
      '/assets/index-ddd.css',
      '/assets/intro-eyes-111.webp',
      '/assets/intro-inside-222.webp',
      '/assets/intro-shell-bottom-333.webp',
      '/assets/intro-shell-top-444.webp',
      '/manifest.webmanifest',
    ])
  })

  it('no mete música, sprites de especies ni chunks de desarrollo', () => {
    const urls = extractShellUrls(SAMPLE_HTML, SAMPLE_FILES).join('\n')
    expect(urls).not.toContain('intro-music')
    expect(urls).not.toContain('charmander')
    expect(urls).not.toContain('bulbasaur')
    expect(urls).not.toContain('Gallery')
    expect(urls).not.toContain('TestPage')
  })
})

describe('extractValidAssetUrls', () => {
  it('lista los /assets/* del juego excluyendo Gallery y TestPage', () => {
    expect(extractValidAssetUrls(SAMPLE_FILES)).toEqual([
      '/assets/PressStart2P-Regular-aaa.woff2',
      '/assets/VT323-Regular-bbb.woff2',
      '/assets/bulbasaur-normal-777.webp',
      '/assets/charmander-normal-666.webp',
      '/assets/index-ccc.js',
      '/assets/index-ddd.css',
      '/assets/intro-eyes-111.webp',
      '/assets/intro-inside-222.webp',
      '/assets/intro-music-555.m4a',
      '/assets/intro-shell-bottom-333.webp',
      '/assets/intro-shell-top-444.webp',
    ])
  })
})

describe('getShellVersion', () => {
  it('cambia si cambia index.html, aunque la versión del juego sea la misma', () => {
    const changed = SAMPLE_HTML.replace('index-ccc.js', 'index-eee.js')

    expect(getShellVersion('v1', changed)).not.toBe(
      getShellVersion('v1', SAMPLE_HTML),
    )
    expect(getShellVersion('v1', SAMPLE_HTML)).toMatch(/^v1-/)
  })
})
