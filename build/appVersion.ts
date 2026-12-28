import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

function toPosixPath(relativePath: string): string {
  return relativePath.split(path.sep).join('/')
}

function collectFiles(rootDir: string, currentDir: string): string[] {
  if (!existsSync(currentDir)) {
    return []
  }

  const entries = readdirSync(currentDir, { withFileTypes: true })
  const files: string[] = []

  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name)
    if (entry.isDirectory()) {
      files.push(...collectFiles(rootDir, fullPath))
    } else if (entry.isFile()) {
      files.push(toPosixPath(path.relative(rootDir, fullPath)))
    }
  }

  return files
}

function isIncludedSrcFile(relativePath: string): boolean {
  if (/\.test\.tsx?$/.test(relativePath)) {
    return false
  }
  if (relativePath.startsWith('src/dev/')) {
    return false
  }
  if (relativePath === 'src/Gallery.tsx') {
    return false
  }
  return true
}

function readSortedDependencies(rootDir: string): string | null {
  const pkgPath = path.join(rootDir, 'package.json')
  if (!existsSync(pkgPath)) {
    return null
  }

  const parsed: unknown = JSON.parse(readFileSync(pkgPath, 'utf8'))
  if (typeof parsed !== 'object' || parsed === null) {
    return null
  }

  const deps =
    'dependencies' in parsed &&
    typeof parsed.dependencies === 'object' &&
    parsed.dependencies !== null &&
    !Array.isArray(parsed.dependencies)
      ? (parsed.dependencies as Record<string, unknown>)
      : {}

  const sortedEntries = Object.keys(deps)
    .sort()
    .map((key) => [key, deps[key]] as const)

  return JSON.stringify(sortedEntries)
}

/**
 * Calcula un identificador de versión de 12 caracteres hexadecimales a partir de
 * los archivos que forman parte del juego en ejecución. Excluye documentación,
 * tests y herramientas de desarrollo para no avisar de cambios que el jugador no ve.
 */
export function computeAppVersion(rootDir: string): string {
  const relativePaths: string[] = []

  if (existsSync(path.join(rootDir, 'index.html'))) {
    relativePaths.push('index.html')
  }

  relativePaths.push(...collectFiles(rootDir, path.join(rootDir, 'public')))
  relativePaths.push(
    ...collectFiles(rootDir, path.join(rootDir, 'src')).filter(
      isIncludedSrcFile,
    ),
  )

  relativePaths.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))

  const hash = createHash('sha256')

  for (const relativePath of relativePaths) {
    hash.update(relativePath)
    hash.update('\0')
    hash.update(readFileSync(path.join(rootDir, relativePath)))
    hash.update('\0')
  }

  const dependencies = readSortedDependencies(rootDir)
  if (dependencies !== null) {
    hash.update('package.json#dependencies\0')
    hash.update(dependencies)
    hash.update('\0')
  }

  return hash.digest('hex').slice(0, 12)
}
