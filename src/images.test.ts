import { describe, expect, it } from 'vitest'

/** Bytes por cada píxel del dibujo. La que más tenía al poner la norma llegaba a 0,23. */
const MAX_BYTES_PER_PIXEL = 0.25

/**
 * Las que pueden pasar del límite, con el suyo: solo si más comprimidas se ven peor.
 * En la PR se enseña la comparación con el original (#122).
 */
const HEAVIER_ON_PURPOSE: Readonly<Record<string, number>> = {
  // Miden 48 y 68 px: casi todo es transparencia fina, y entre las dos pesan 5 KB.
  'creatures/tears-left.webp': 0.9,
  'creatures/tears-right.webp': 0.75,
}

/** Los dibujos del juego. Los de `icons/` son los originales del icono: nadie los baja. */
const images = Object.entries(
  import.meta.glob<string>(
    [
      './assets/**/*.{webp,png,jpg,jpeg,gif,avif,svg,bmp}',
      '!./assets/icons/**',
    ],
    { query: '?inline', import: 'default', eager: true },
  ),
).map(([path, dataUrl]) => ({
  name: path.replace('./assets/', ''),
  dataUrl,
}))

function readBytes(dataUrl: string): DataView {
  const bytes = Uint8Array.from(atob(dataUrl.split(',')[1]), (char) =>
    char.charCodeAt(0),
  )
  return new DataView(bytes.buffer)
}

/** Los píxeles de un WebP. Cada tipo guarda el ancho y el alto en un sitio de la cabecera. */
function countPixels(bytes: DataView): number {
  const type = String.fromCharCode(
    ...[12, 13, 14, 15].map((position) => bytes.getUint8(position)),
  )
  switch (type) {
    // Con transparencia: 24 bits para cada medida, menos 1.
    case 'VP8X': {
      const size = (at: number) =>
        bytes.getUint16(at, true) + bytes.getUint8(at + 2) * 65536 + 1
      return size(24) * size(27)
    }
    // Sin transparencia: 14 bits para cada medida.
    case 'VP8 ':
      return (
        (bytes.getUint16(26, true) & 0x3fff) *
        (bytes.getUint16(28, true) & 0x3fff)
      )
    // Sin pérdida: las dos seguidas, de 14 bits y menos 1.
    case 'VP8L': {
      const sizes = bytes.getUint32(21, true)
      return ((sizes & 0x3fff) + 1) * (((sizes >> 14) & 0x3fff) + 1)
    }
    default:
      throw new Error(`Tipo de WebP desconocido: «${type}»`)
  }
}

describe('los dibujos pesan poco', () => {
  it('están todos', () => {
    expect(images.length).toBeGreaterThan(70)
  })

  it.each(images)('$name va en WebP y bien comprimido', ({ name, dataUrl }) => {
    expect(name).toMatch(/\.webp$/)

    const bytes = readBytes(dataUrl)
    expect(bytes.byteLength / countPixels(bytes)).toBeLessThanOrEqual(
      HEAVIER_ON_PURPOSE[name] ?? MAX_BYTES_PER_PIXEL,
    )
  })

  it('las que pueden pesar más existen: si no, la excepción sobra', () => {
    const names = images.map(({ name }) => name)
    for (const name of Object.keys(HEAVIER_ON_PURPOSE)) {
      expect(names).toContain(name)
    }
  })
})
