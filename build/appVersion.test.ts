import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { computeAppVersion } from './appVersion.ts'

const tempDirs: string[] = []

function createFixtureProject(): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'egg-pocket-version-'))
  tempDirs.push(dir)

  writeFile(dir, 'index.html', '<html><body>EggPocket</body></html>\n')
  writeFile(
    dir,
    'package.json',
    JSON.stringify({
      name: 'egg-pocket',
      scripts: { dev: 'vite' },
      dependencies: { react: '^19.3.1', 'react-dom': '^19.3.1' },
      devDependencies: { vitest: '^5.1.2' },
    }),
  )
  writeFile(dir, 'public/manifest.webmanifest', '{"name":"EggPocket"}\n')
  writeFile(dir, 'src/App.tsx', 'export function App() { return null }\n')
  writeFile(dir, 'src/game/needs.ts', 'export const MAX_NEED = 100\n')
  writeFile(dir, 'src/game/needs.test.ts', 'export {}\n')
  writeFile(
    dir,
    'src/dev/TestPage.tsx',
    'export function TestPage() { return null }\n',
  )
  writeFile(
    dir,
    'src/Gallery.tsx',
    'export function Gallery() { return null }\n',
  )
  writeFile(dir, 'AGENTS.md', '# Reglas\n')
  writeFile(dir, 'README.md', '# EggPocket\n')
  writeFile(dir, 'PROJECT_STRUCTURE.md', '# Estructura\n')
  writeFile(dir, 'docs/diseno/diseno.md', '# Diseño\n')

  return dir
}

function writeFile(root: string, relativePath: string, content: string): void {
  const target = path.join(root, relativePath)
  mkdirSync(path.dirname(target), { recursive: true })
  writeFileSync(target, content)
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()
    if (dir !== undefined) {
      rmSync(dir, { recursive: true, force: true })
    }
  }
})

describe('computeAppVersion', () => {
  it('devuelve un hash hexadecimal de 12 caracteres y es determinista', () => {
    const dir = createFixtureProject()

    const first = computeAppVersion(dir)
    const second = computeAppVersion(dir)

    expect(first).toMatch(/^[0-9a-f]{12}$/)
    expect(second).toBe(first)
  })

  it.each([
    ['src/game/needs.ts', 'export const MAX_NEED = 120\n'],
    ['src/App.tsx', 'export function App() { return "v2" }\n'],
    ['index.html', '<html><body>EggPocket v2</body></html>\n'],
    ['public/manifest.webmanifest', '{"name":"EggPocket 2"}\n'],
    [
      'package.json',
      JSON.stringify({
        name: 'egg-pocket',
        scripts: { dev: 'vite' },
        dependencies: { react: '^19.4.0', 'react-dom': '^19.3.1' },
        devDependencies: { vitest: '^5.1.2' },
      }),
    ],
  ])('cambia cuando se modifica %s', (relativePath, content) => {
    const dir = createFixtureProject()
    const before = computeAppVersion(dir)

    writeFile(dir, relativePath, content)

    expect(computeAppVersion(dir)).not.toBe(before)
  })

  it.each([
    ['AGENTS.md', '# Reglas actualizadas\n'],
    ['docs/diseno/diseno.md', '# Diseño actualizado\n'],
    ['README.md', '# EggPocket actualizado\n'],
    ['PROJECT_STRUCTURE.md', '# Estructura actualizada\n'],
    ['src/game/needs.test.ts', 'export const changed = true\n'],
    ['src/dev/TestPage.tsx', 'export function TestPage() { return "dev" }\n'],
    ['src/Gallery.tsx', 'export function Gallery() { return "gallery" }\n'],
    [
      'package.json',
      JSON.stringify({
        name: 'egg-pocket',
        scripts: { dev: 'vite --host', lint: 'oxlint' },
        dependencies: { react: '^19.3.1', 'react-dom': '^19.3.1' },
        devDependencies: { vitest: '^6.0.0' },
      }),
    ],
  ])('no cambia cuando solo se modifica %s', (relativePath, content) => {
    const dir = createFixtureProject()
    const before = computeAppVersion(dir)

    writeFile(dir, relativePath, content)

    expect(computeAppVersion(dir)).toBe(before)
  })

  it('no depende del orden de las claves en dependencies de package.json', () => {
    const dir = createFixtureProject()
    const before = computeAppVersion(dir)

    writeFile(
      dir,
      'package.json',
      JSON.stringify({
        name: 'egg-pocket',
        scripts: { dev: 'vite' },
        dependencies: { 'react-dom': '^19.3.1', react: '^19.3.1' },
        devDependencies: { vitest: '^5.1.2' },
      }),
    )

    expect(computeAppVersion(dir)).toBe(before)
  })
})
