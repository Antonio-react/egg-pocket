import { describe, expect, it } from 'vitest'
import { compileSpriteToPaths, patchRows, shiftGridDown } from './pixelArt.ts'

describe('compileSpriteToPaths', () => {
  it('agrupa píxeles horizontales adyacentes y combina tramos del mismo color en un único path', () => {
    const sprite = {
      width: 4,
      height: 2,
      palette: {
        A: '#ff0000',
        B: '#00ff00',
      },
      grid: ['AA.B', '.AA.'],
    }

    const compiled = compileSpriteToPaths(sprite)

    expect(compiled).toEqual({
      width: 4,
      height: 2,
      paths: [
        {
          color: '#ff0000',
          d: 'M 0 0 h 2 v 1 h -2 Z M 1 1 h 2 v 1 h -2 Z',
        },
        {
          color: '#00ff00',
          d: 'M 3 0 h 1 v 1 h -1 Z',
        },
      ],
    })
  })

  it('ignora puntos y espacios como píxeles transparentes', () => {
    const compiled = compileSpriteToPaths({
      width: 3,
      height: 1,
      palette: { X: '#112233' },
      grid: ['.X '],
    })

    expect(compiled.paths).toEqual([
      {
        color: '#112233',
        d: 'M 1 0 h 1 v 1 h -1 Z',
      },
    ])
  })

  it('devuelve paths vacíos cuando toda la cuadrícula es transparente', () => {
    const compiled = compileSpriteToPaths({
      width: 2,
      height: 2,
      palette: {},
      grid: ['..', '  '],
    })

    expect(compiled).toEqual({
      width: 2,
      height: 2,
      paths: [],
    })
  })

  it('ordena los colores de forma determinista por primera aparición', () => {
    const compiled = compileSpriteToPaths({
      width: 3,
      height: 1,
      palette: {
        Z: '#111111',
        A: '#222222',
      },
      grid: ['ZAZ'],
    })

    expect(compiled.paths.map((path) => path.color)).toEqual([
      '#111111',
      '#222222',
    ])
    expect(compiled.paths[0]?.d).toBe(
      'M 0 0 h 1 v 1 h -1 Z M 2 0 h 1 v 1 h -1 Z',
    )
  })

  it('lanza error si el número de filas no coincide con height', () => {
    expect(() =>
      compileSpriteToPaths({
        width: 2,
        height: 2,
        palette: { A: '#000000' },
        grid: ['AA'],
      }),
    ).toThrow(/height/i)
  })

  it('lanza error si una fila no coincide con width', () => {
    expect(() =>
      compileSpriteToPaths({
        width: 3,
        height: 1,
        palette: { A: '#000000' },
        grid: ['AA'],
      }),
    ).toThrow(/width/i)
  })

  it('lanza error si hay un carácter que no existe en la paleta', () => {
    expect(() =>
      compileSpriteToPaths({
        width: 2,
        height: 1,
        palette: { A: '#000000' },
        grid: ['AB'],
      }),
    ).toThrow(/B/)
  })
})

describe('patchRows', () => {
  it('sustituye filas por índice sin mutar la matriz original', () => {
    const base = ['....', 'AAAA', 'BBBB', '....']
    const patched = patchRows(base, {
      1: 'CCCC',
      3: 'DDDD',
    })

    expect(patched).toEqual(['....', 'CCCC', 'BBBB', 'DDDD'])
    expect(base).toEqual(['....', 'AAAA', 'BBBB', '....'])
  })

  it('lanza error si el índice de fila está fuera de rango', () => {
    expect(() => patchRows(['AA', 'BB'], { 2: 'CC' })).toThrow(/rango/i)
  })
})

describe('shiftGridDown', () => {
  it('desplaza las filas hacia abajo rellenando arriba con puntos y conservando la altura', () => {
    const base = ['AAAA', 'BBBB', 'CCCC', '....']
    const shifted = shiftGridDown(base, 1)

    expect(shifted).toEqual(['....', 'AAAA', 'BBBB', 'CCCC'])
    expect(base).toEqual(['AAAA', 'BBBB', 'CCCC', '....'])
  })

  it('devuelve una copia exacta si rows es 0', () => {
    const base = ['AA', 'BB']
    const shifted = shiftGridDown(base, 0)

    expect(shifted).toEqual(base)
    expect(shifted).not.toBe(base)
  })
})
