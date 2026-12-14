/** Mapa de carácter de cuadrícula a color hexadecimal o CSS. */
export type PixelPalette = Readonly<Record<string, string>>

/** Definición en cuadrícula ASCII de un sprite pixel art. */
export interface PixelSprite {
  readonly width: number
  readonly height: number
  readonly palette: PixelPalette
  readonly grid: readonly string[]
}

/** Trazo SVG combinado para todos los píxeles de un mismo color. */
export interface CompiledPath {
  readonly color: string
  readonly d: string
}

/** Sprite compilado listo para renderizar dentro de un `<svg>` con `crispEdges`. */
export interface CompiledSprite {
  readonly width: number
  readonly height: number
  readonly paths: readonly CompiledPath[]
}

function isTransparentPixel(symbol: string): boolean {
  return symbol === '.' || symbol === ' '
}

/**
 * Sustituye filas concretas por índice devolviendo una nueva matriz sin mutar `baseGrid`.
 */
export function patchRows(
  baseGrid: readonly string[],
  patches: Readonly<Record<number, string>>,
): string[] {
  const result = [...baseGrid]
  for (const [indexKey, row] of Object.entries(patches)) {
    const index = Number(indexKey)
    if (!Number.isInteger(index) || index < 0 || index >= baseGrid.length) {
      throw new RangeError(
        `Índice de fila fuera de rango (${indexKey}) para matriz de ${baseGrid.length} filas.`,
      )
    }
    result[index] = row
  }
  return result
}

/**
 * Desplaza el contenido de la cuadrícula hacia abajo conservando su altura.
 * Útil para poses agachadas o dormidas manteniendo la base alineada.
 */
export function shiftGridDown(
  baseGrid: readonly string[],
  rows: number,
): string[] {
  if (rows <= 0) {
    return [...baseGrid]
  }
  if (baseGrid.length === 0) {
    return []
  }

  const width = baseGrid[0]?.length ?? 0
  const emptyRow = '.'.repeat(width)
  const effectiveShift = Math.min(rows, baseGrid.length)
  const padding = Array.from({ length: effectiveShift }, () => emptyRow)
  return [...padding, ...baseGrid.slice(0, baseGrid.length - effectiveShift)]
}

/**
 * Compila una cuadrícula pixel art en rutas SVG compactas (RLE horizontal por color).
 * Agrupa tramos adyacentes en rectángulos `M x y h w v 1 h -w Z` y los une por color.
 */
export function compileSpriteToPaths(sprite: PixelSprite): CompiledSprite {
  const { width, height, palette, grid } = sprite

  if (grid.length !== height) {
    throw new Error(
      `La cuadrícula tiene ${grid.length} filas, pero height es ${height}.`,
    )
  }

  const segmentsByColor = new Map<string, string[]>()

  for (let y = 0; y < height; y++) {
    const row = grid[y]
    if (row === undefined || row.length !== width) {
      throw new Error(
        `La fila ${y} tiene longitud ${row?.length ?? 0}, pero width es ${width}.`,
      )
    }

    let x = 0
    while (x < width) {
      const symbol = row[x]!
      if (isTransparentPixel(symbol)) {
        x++
        continue
      }

      const color = palette[symbol]
      if (color === undefined) {
        throw new Error(
          `El símbolo "${symbol}" en (${x}, ${y}) no existe en la paleta del sprite.`,
        )
      }

      let runEnd = x + 1
      while (runEnd < width && row[runEnd] === symbol) {
        runEnd++
      }

      const runWidth = runEnd - x
      const command = `M ${x} ${y} h ${runWidth} v 1 h -${runWidth} Z`
      const segments = segmentsByColor.get(color)
      if (segments) {
        segments.push(command)
      } else {
        segmentsByColor.set(color, [command])
      }

      x = runEnd
    }
  }

  const paths: CompiledPath[] = []
  for (const [color, segments] of segmentsByColor.entries()) {
    paths.push({
      color,
      d: segments.join(' '),
    })
  }

  return {
    width,
    height,
    paths,
  }
}
