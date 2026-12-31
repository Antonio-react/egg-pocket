import { describe, expect, it } from 'vitest'
import html from '../index.html?raw'
import manifestText from '../public/manifest.webmanifest?raw'
import css from './index.css?raw'
import { INTRO_SKY_COLOR } from './ui/intro/drawIntro.ts'
import {
  SCREEN_BACKGROUND_CLASS,
  SCREEN_BACKGROUND_COLOR,
} from './ui/screens/metadata.ts'

interface ManifestIcon {
  src: string
  sizes: string
  type: string
  purpose: string
}

interface Manifest {
  name: string
  short_name: string
  lang: string
  id: string
  start_url: string
  scope: string
  display: string
  orientation: string
  background_color: string
  theme_color: string
  icons: ManifestIcon[]
}

const manifest = JSON.parse(manifestText) as Manifest

/** Los PNG de `public/`, como texto en base64, con la ruta que usa la web. */
const pngs = new Map(
  Object.entries(
    import.meta.glob<string>('../public/*.png', {
      query: '?inline',
      import: 'default',
      eager: true,
    }),
  ).map(([path, dataUrl]) => [path.replace('../public', ''), dataUrl]),
)

function pngBytes(src: string): DataView {
  const dataUrl = pngs.get(src)
  if (!dataUrl) throw new Error(`No existe public${src}`)
  const bytes = Uint8Array.from(atob(dataUrl.split(',')[1]), (char) =>
    char.charCodeAt(0),
  )
  return new DataView(bytes.buffer)
}

/** Ancho y alto de verdad: van en los bytes 16 a 23 de cualquier PNG. */
function pngSize(src: string): string {
  const bytes = pngBytes(src)
  return `${bytes.getUint32(16)}x${bytes.getUint32(20)}`
}

/** El valor de un atributo en la única etiqueta que contiene `marker`. */
function attribute(marker: string, name: string): string | undefined {
  const tags = [...html.matchAll(/<(?:link|meta)\b[^>]*>/g)]
    .map((match) => match[0])
    .filter((tag) => tag.includes(marker))
  expect(tags).toHaveLength(1)
  return tags[0].match(new RegExp(`${name}="([^"]*)"`))?.[1]
}

describe('instalar el juego como app', () => {
  it('se llama EggPocket y está en español', () => {
    expect(manifest.name).toBe('EggPocket')
    expect(manifest.short_name).toBe('EggPocket')
    expect(manifest.lang).toBe('es')
  })

  it('se abre en la página principal y sin la barra del navegador', () => {
    expect(manifest.id).toBe('/')
    expect(manifest.start_url).toBe('/')
    expect(manifest.scope).toBe('/')
    expect(manifest.display).toBe('standalone')
  })

  it('se queda en vertical, como todas las pantallas', () => {
    expect(manifest.orientation).toBe('portrait')
  })

  it('los colores llevan la almohadilla: sin ella, el móvil los ignora', () => {
    expect(manifest.background_color).toMatch(/^#[0-9a-f]{6}$/i)
    expect(manifest.theme_color).toMatch(/^#[0-9a-f]{6}$/i)
  })

  it('los iconos existen y miden lo que dicen', () => {
    for (const icon of manifest.icons) {
      expect(icon.type).toBe('image/png')
      expect(pngSize(icon.src), icon.src).toBe(icon.sizes)
    }
  })

  it('hay iconos normales de 192 y 512, y uno que Android puede recortar', () => {
    const sizesFor = (purpose: string) =>
      manifest.icons
        .filter((icon) => icon.purpose === purpose)
        .map((icon) => icon.sizes)

    expect(sizesFor('any')).toEqual(['192x192', '512x512'])
    expect(sizesFor('maskable')).toEqual(['512x512'])
  })

  it('el que se recorta es el que tiene el huevo más pequeño', () => {
    for (const icon of manifest.icons) {
      expect(icon.purpose === 'maskable', icon.src).toBe(
        icon.src.includes('maskable'),
      )
    }
  })

  it('ningún icono es transparente: el móvil rellenaría el hueco', () => {
    expect(pngs.size).toBeGreaterThan(0)
    for (const src of pngs.keys()) {
      // Byte 25: tipo de color. El 2 es RGB, sin canal de transparencia.
      expect(pngBytes(src).getUint8(25), src).toBe(2)
    }
  })

  it('no sobra ningún icono en public/', () => {
    const used = [
      ...manifest.icons.map((icon) => icon.src),
      attribute('rel="apple-touch-icon"', 'href'),
      attribute('rel="icon"', 'href'),
    ]
    expect([...pngs.keys()].sort()).toEqual(used.sort())
  })

  it('la página enlaza el manifest', () => {
    expect(attribute('rel="manifest"', 'href')).toBe('/manifest.webmanifest')
  })

  it('la página enlaza el icono del iPhone, de 180 x 180', () => {
    const href = attribute('rel="apple-touch-icon"', 'href')
    expect(href).toBe('/apple-touch-icon.png')
    expect(pngSize('/apple-touch-icon.png')).toBe('180x180')
  })

  // Sin este enlace, el navegador pide /favicon.ico, que no existe: recibe la
  // página del juego y pone un icono genérico.
  // Chrome lo baja al abrir el juego y lo enseña muy pequeño: por eso tiene el suyo.
  it('la pestaña del navegador enlaza un icono pequeño', () => {
    const href = attribute('rel="icon"', 'href') ?? ''
    expect(href).toBe('/favicon-96.png')
    expect(pngSize(href)).toBe('96x96')
    expect(attribute('rel="icon"', 'type')).toBe('image/png')
    expect(attribute('rel="icon"', 'sizes')).toBe(pngSize(href))
  })

  it('el color de la barra es el mismo en la página y en el manifest', () => {
    expect(attribute('name="theme-color"', 'content')).toBe(
      manifest.theme_color,
    )
  })
})

/**
 * En el iPhone la franja de la hora no hace caso a `theme-color`: se tiñe con el
 * fondo de la página. Se abre con el azul de la intro, y cada pantalla da el suyo.
 */
describe('color de la franja de arriba', () => {
  it('el juego se abre con el azul de la intro, sin saltos de color', () => {
    expect(manifest.background_color).toBe(INTRO_SKY_COLOR)
    expect(manifest.theme_color).toBe(INTRO_SKY_COLOR)
    expect(html).toContain(`--iphone-clock-color: ${INTRO_SKY_COLOR};`)
    expect(html).toMatch(
      new RegExp(`html:has\\(#root:empty\\)[^}]*${INTRO_SKY_COLOR}`),
    )
  })

  it('el fondo de la página es el de las pantallas', () => {
    const body = css.match(/\n {2}body \{([^}]*)\}/)?.[1] ?? ''

    expect(body).toContain(`background-color: ${SCREEN_BACKGROUND_COLOR};`)
  })

  // El iPhone tiñe la franja con el fondo de la página: con el gris se veía oscura.
  it('en el iPhone instalado, la página lleva el color de cada pantalla', () => {
    expect(css).toMatch(
      /\n {2}body \{[\s\S]*@media \(display-mode: standalone\) \{\s*@supports \(-webkit-touch-callout: none\) \{\s*body \{\s*background-color: var\(--iphone-clock-color, #2b2b2e\);/,
    )
  })

  it('la clase y el color del fondo de las pantallas son el mismo', () => {
    expect(SCREEN_BACKGROUND_CLASS).toBe(`bg-[${SCREEN_BACKGROUND_COLOR}]`)
  })
})

describe('sin pull-to-refresh al deslizar hacia abajo', () => {
  it('impide el rebote y la recarga en toda la página sin bloquear el scroll', () => {
    const htmlRule = css.match(/\n {2}html \{([^}]*)\}/)?.[1] ?? ''
    const bodyRule = css.match(/\n {2}body \{([^}]*)\}/)?.[1] ?? ''

    expect(htmlRule).toContain('overscroll-behavior: none;')
    // No se pone `touch-action` aquí para mantener el scroll en `/?pruebas` y `/?galeria`.
    expect(htmlRule).not.toContain('touch-action')
    expect(bodyRule).toContain('overscroll-behavior: none;')
  })
})

describe('el juego por debajo de la hora en el iPhone', () => {
  // Sin esto la página acaba 62 px antes que la pantalla y el iPhone corta el juego ahí.
  it('la página mide la pantalla entera, solo con la app instalada', () => {
    expect(css).toMatch(
      /@media \(display-mode: standalone\) \{\s*@supports \(-webkit-touch-callout: none\) \{\s*html \{\s*min-height: 100vh;/,
    )
  })

  // Al medir más, el iPhone dejaba arrastrar la página y asomaba el fondo.
  it('la página no se arrastra con el dedo, pero se puede ampliar', () => {
    const html = css.match(/html \{([^}]*min-height: 100vh;[^}]*)\}/)?.[1] ?? ''

    expect(html).toContain('touch-action: pinch-zoom;')
  })

  const viewport = attribute('name="viewport"', 'content')
  const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1] ?? ''

  /** El `viewport` que queda al abrir la página en ese móvil. */
  function viewportWith(standalone: boolean | undefined): string | undefined {
    const meta = { content: viewport }
    // oxlint-disable-next-line no-new-func
    new Function('navigator', 'document', script)(
      { standalone },
      { querySelector: () => meta },
    )
    return meta.content
  }

  it('pide la franja transparente', () => {
    expect(attribute('name="apple-mobile-web-app-capable"', 'content')).toBe(
      'yes',
    )
    expect(
      attribute('name="apple-mobile-web-app-status-bar-style"', 'content'),
    ).toBe('black-translucent')
  })

  it('ocupa toda la pantalla solo en el iPhone con la app instalada', () => {
    expect(viewportWith(true)).toBe(`${viewport}, viewport-fit=cover`)
    expect(viewportWith(false)).toBe(viewport)
    expect(viewportWith(undefined)).toBe(viewport)
  })
})

describe('sin el traductor del navegador, que vaciaba la pantalla', () => {
  it('toda la página pide que no se traduzca', () => {
    expect(html).toMatch(/<html [^>]*translate="no"/)
  })

  it('Chrome no ofrece traducirla', () => {
    expect(attribute('name="google"', 'content')).toBe('notranslate')
  })
})
