import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** Cada test empieza sin nada precargado, como al abrir el juego. */
async function loadedBy(
  ...creatures: Parameters<
    (typeof import('./preload.ts'))['preloadGameAssets']
  >[0][]
): Promise<string[]> {
  const urls: string[] = []
  vi.stubGlobal(
    'Image',
    class {
      set src(url: string) {
        urls.push(url.replace(/^.*\//, '').replace(/\.webp.*$/, ''))
      }
      decode() {
        return Promise.resolve()
      }
    },
  )
  const { preloadGameAssets } = await import('./preload.ts')
  creatures.forEach(preloadGameAssets)
  return urls
}

const EGG = { hatchAt: 0, lastWarmedAt: null }

describe('preloadGameAssets', () => {
  beforeEach(() => {
    vi.resetModules()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('sin criatura adelanta a Oak, los tres huevos y la fogata, y nada más', async () => {
    const urls = await loadedBy(null)

    expect(urls).toEqual([
      'oak',
      'egg-bulbasaur',
      'egg-charmander',
      'egg-squirtle',
      'campfire-lit-base',
      'campfire-flame',
      'campfire-unlit',
    ])
  })

  it('con huevo adelanta la eclosión antes que la casa, y solo de su especie', async () => {
    const urls = await loadedBy({ speciesId: 'charmander', stage: 1, egg: EGG })

    expect(urls.slice(0, 4)).toEqual([
      'charmander-day',
      'charmander-lava',
      'moon',
      'moon-shadow',
    ])
    expect(urls.indexOf('charmander-normal')).toBeLessThan(
      urls.indexOf('sponge'),
    )
    expect(urls).toContain('eggshell-charmander')
    expect(urls).toContain('oak')
    expect(urls).not.toContain('berry-charmander-bitten')
    expect(urls).not.toContain('berry-charmander-last')
    expect(urls.join()).not.toMatch(/bulbasaur|squirtle/)
  })

  // Es lo que hay detrás de la intro (#93): si se salta enseguida, ya tiene que estar.
  it('ya nacida empieza por la casa y Oak, y deja los cuidados para el final', async () => {
    const urls = await loadedBy({ speciesId: 'squirtle', stage: 1, egg: null })

    expect(urls.slice(0, 4)).toEqual([
      'squirtle-day',
      'moon',
      'moon-shadow',
      'oak',
    ])
    expect(urls.indexOf('squirtle-sleeping')).toBeLessThan(
      urls.indexOf('sponge'),
    )
    expect(urls).toContain('berry-squirtle-whole')
  })

  it('ya nacida no pide el huevo ni la fogata', async () => {
    const urls = await loadedBy({ speciesId: 'squirtle', stage: 1, egg: null })

    expect(urls).toContain('squirtle-sleeping')
    expect(urls).toContain('oak')
    expect(urls).not.toContain('berry-squirtle-bitten')
    expect(urls).not.toContain('berry-squirtle-last')
    expect(urls.join()).not.toMatch(/campfire|egg-squirtle/)
  })

  it('no pide ninguna imagen dos veces al avanzar la partida', async () => {
    const urls = await loadedBy(
      null,
      { speciesId: 'bulbasaur', stage: 1, egg: EGG },
      { speciesId: 'bulbasaur', stage: 1, egg: null },
    )

    expect(new Set(urls).size).toBe(urls.length)
  })

  it('con Ivysaur (fase 2) solo adelanta sus piezas por capas y no baja sprites de bebé', async () => {
    const urls = await loadedBy({ speciesId: 'bulbasaur', stage: 2, egg: null })

    expect(urls).toContain('ivysaur-body-standing')
    expect(urls).toContain('ivysaur-face-eat-bite')
    expect(urls).toContain('ivysaur-mud-sleeping')
    expect(urls).toContain('tears-left')
    expect(urls).toContain('tears-right')
    expect(urls.join()).not.toMatch(
      /bulbasaur-(normal|happy|sad|hungry|dirty|sleeping|peeking|eat-)|eggshell-bulbasaur/,
    )
    expect(new Set(urls).size).toBe(urls.length)
  })

  it('con Charmeleon (fase 2) solo adelanta sus piezas por capas y la baya mordida, sin sprites de bebé', async () => {
    const urls = await loadedBy({
      speciesId: 'charmander',
      stage: 2,
      egg: null,
    })

    expect(urls).toContain('charmeleon-body-standing')
    expect(urls).toContain('charmeleon-body-eating')
    expect(urls).toContain('charmeleon-face-eat-bite')
    expect(urls).toContain('charmeleon-mud-eating')
    expect(urls).toContain('charmeleon-hands-eating')
    expect(urls).toContain('charmeleon-hands-eating-dirty')
    expect(urls).toContain('charmeleon-mud-sleeping')
    expect(urls).toContain('berry-charmander-whole')
    expect(urls).toContain('berry-charmander-bitten')
    expect(urls).toContain('berry-charmander-last')
    expect(urls).toContain('tears-left')
    expect(urls).toContain('tears-right')
    expect(urls.join()).not.toMatch(
      /charmander-(normal|happy|sad|hungry|dirty|sleeping|peeking|eat-)|eggshell-charmander/,
    )
    expect(new Set(urls).size).toBe(urls.length)
  })

  it('con Wartortle (fase 2) solo adelanta sus piezas por capas y la baya mordida, sin sprites de bebé', async () => {
    const urls = await loadedBy({ speciesId: 'squirtle', stage: 2, egg: null })

    expect(urls).toContain('wartortle-body-standing')
    expect(urls).toContain('wartortle-body-eating')
    expect(urls).toContain('wartortle-face-eat-bite')
    expect(urls).toContain('wartortle-mud-eating')
    expect(urls).toContain('wartortle-hands-eating')
    expect(urls).toContain('wartortle-hands-eating-dirty')
    expect(urls).toContain('wartortle-mud-sleeping')
    expect(urls).toContain('berry-squirtle-whole')
    expect(urls).toContain('berry-squirtle-bitten')
    expect(urls).toContain('berry-squirtle-last')
    expect(urls).toContain('tears-left')
    expect(urls).toContain('tears-right')
    expect(urls.join()).not.toMatch(
      /squirtle-(normal|happy|sad|hungry|dirty|sleeping|peeking|eat-)|eggshell-squirtle/,
    )
    expect(new Set(urls).size).toBe(urls.length)
  })
})
