import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createIntroMusic, INTRO_MUSIC_SECONDS } from './introMusic.ts'

/** El sonido del móvil, de mentira: apunta qué se le pide. */
class FakeContext {
  state = 'suspended'
  currentTime = 100
  destination = {}
  started: number[] = []
  stopped = 0
  fades: number[] = []

  constructor() {
    contexts.push(this)
  }

  resume() {
    if (this.state !== 'closed') this.state = 'running'
    return Promise.resolve()
  }

  suspend() {
    this.state = 'suspended'
    return Promise.resolve()
  }

  close() {
    this.state = 'closed'
    return Promise.resolve()
  }

  createGain() {
    return {
      connect: () => {},
      gain: {
        setValueAtTime: () => {},
        linearRampToValueAtTime: (value: number) => this.fades.push(value),
      },
    }
  }

  createBufferSource() {
    return {
      buffer: null,
      connect: () => {},
      start: (_: number, at: number) => this.started.push(at),
      stop: () => {
        this.stopped += 1
      },
    }
  }

  decodeAudioData() {
    return Promise.resolve({ duration: INTRO_MUSIC_SECONDS })
  }
}

let contexts: FakeContext[] = []
let listeners: Map<string, () => void>
const page = { hidden: false }
const download = vi.fn<() => Promise<{ arrayBuffer: () => unknown }>>()

/** Espera a que acaben la descarga y lo que va detrás. */
async function settle() {
  await vi.advanceTimersByTimeAsync(0)
}

function hidePage(hidden: boolean) {
  page.hidden = hidden
  listeners.get('visibilitychange')?.()
}

beforeEach(() => {
  vi.useFakeTimers()
  contexts = []
  listeners = new Map()
  page.hidden = false
  download.mockReset()
  download.mockResolvedValue({ arrayBuffer: () => new ArrayBuffer(8) })
  vi.stubGlobal('AudioContext', FakeContext)
  vi.stubGlobal('fetch', download)
  vi.stubGlobal('window', { setTimeout })
  vi.stubGlobal(
    'document',
    Object.assign(page, {
      addEventListener: (name: string, run: () => void) =>
        listeners.set(name, run),
      removeEventListener: (name: string) => listeners.delete(name),
    }),
  )
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('la música de la intro', () => {
  it('sin activarla no se baja ni se prepara nada', async () => {
    const music = createIntroMusic(() => 2)
    await settle()
    music.finish()

    expect(download).not.toHaveBeenCalled()
    expect(contexts).toHaveLength(0)
    expect(music.getPosition()).toBeNull()
  })

  it('al activarla suena por donde va la intro, no desde el principio', async () => {
    const music = createIntroMusic(() => 3.8)
    music.setOn(true)
    await settle()

    expect(contexts[0].started).toEqual([3.8])
    contexts[0].currentTime += 1.5
    expect(music.getPosition()).toBeCloseTo(5.3)
  })

  it('si tarda en bajarse, entra por donde va la intro en ese momento', async () => {
    let time = 1
    let arrive = () => {}
    download.mockReturnValue(
      new Promise((resolve) => {
        arrive = () => resolve({ arrayBuffer: () => new ArrayBuffer(8) })
      }),
    )
    const music = createIntroMusic(() => time)
    music.setOn(true)
    await settle()
    expect(music.getPosition()).toBeNull()

    time = 4
    arrive()
    await settle()
    expect(contexts[0].started).toEqual([4])
  })

  it('al silenciarla se calla, y al volver a activarla no se baja otra vez', async () => {
    let time = 2
    const music = createIntroMusic(() => time)
    music.setOn(true)
    await settle()
    music.setOn(false)
    expect(contexts[0].stopped).toBe(1)
    expect(music.getPosition()).toBeNull()

    time = 5
    music.setOn(true)
    await settle()
    expect(contexts[0].started).toEqual([2, 5])
    expect(download).toHaveBeenCalledTimes(1)
    expect(contexts).toHaveLength(1)
  })

  it('si se silencia mientras se baja, no suena al llegar', async () => {
    const music = createIntroMusic(() => 2)
    music.setOn(true)
    music.setOn(false)
    await settle()

    expect(contexts[0].started).toEqual([])
  })

  it('cuando se acaba deja de mandar en la intro', async () => {
    const music = createIntroMusic(() => 9)
    music.setOn(true)
    await settle()
    contexts[0].currentTime += 1

    expect(music.getPosition()).toBeNull()
  })

  it('si la intro ya ha pasado de su final, no suena', async () => {
    const music = createIntroMusic(() => INTRO_MUSIC_SECONDS + 1)
    music.setOn(true)
    await settle()

    expect(contexts[0].started).toEqual([])
  })

  it('al entrar en el juego se apaga poco a poco y se cierra', async () => {
    const music = createIntroMusic(() => 2)
    music.setOn(true)
    await settle()
    music.finish()

    expect(music.getPosition()).toBeNull()
    expect(contexts[0].fades).toEqual([0])
    expect(contexts[0].state).toBe('running')
    await vi.advanceTimersByTimeAsync(500)
    expect(contexts[0].state).toBe('closed')
    expect(listeners.size).toBe(0)
  })

  it('si se entra mientras se baja, no suena después dentro del juego', async () => {
    const music = createIntroMusic(() => 2)
    music.setOn(true)
    music.finish()
    await vi.advanceTimersByTimeAsync(1000)

    expect(contexts[0].started).toEqual([])
    // Se avisa dos veces: al tocar y al quitarse la pantalla.
    expect(() => music.finish()).not.toThrow()
  })

  it('con el juego en segundo plano se para, y sigue al volver', async () => {
    const music = createIntroMusic(() => 2)
    music.setOn(true)
    await settle()
    hidePage(true)
    expect(contexts[0].state).toBe('suspended')
    hidePage(false)
    expect(contexts[0].state).toBe('running')
  })

  it('silenciada, no vuelve a sonar al volver de otra app', async () => {
    const music = createIntroMusic(() => 2)
    music.setOn(true)
    await settle()
    music.setOn(false)
    hidePage(true)
    hidePage(false)

    expect(contexts[0].state).toBe('suspended')
  })

  it('si falla la descarga, al apagarla y encenderla lo vuelve a intentar', async () => {
    let time = 2
    download.mockRejectedValueOnce(new Error('Sin internet'))
    const music = createIntroMusic(() => time)
    music.setOn(true)
    await settle()
    expect(contexts[0].started).toEqual([])

    music.setOn(false)
    time = 5
    music.setOn(true)
    await settle()
    expect(download).toHaveBeenCalledTimes(2)
    expect(contexts[0].started).toEqual([5])
    expect(contexts).toHaveLength(1)
  })

  it('si el servidor contesta con un error, también lo vuelve a intentar', async () => {
    const decode = vi
      .spyOn(FakeContext.prototype, 'decodeAudioData')
      .mockRejectedValueOnce(new Error('No es un sonido'))
    const music = createIntroMusic(() => 2)
    music.setOn(true)
    await settle()
    music.setOn(false)
    music.setOn(true)
    await settle()

    expect(decode).toHaveBeenCalledTimes(2)
    expect(contexts[0].started).toEqual([2])
    decode.mockRestore()
  })

  it('tocar el botón varias veces mientras se baja no la baja más de una vez', async () => {
    const music = createIntroMusic(() => 2)
    music.setOn(true)
    music.setOn(false)
    music.setOn(true)
    await settle()

    expect(download).toHaveBeenCalledTimes(1)
    expect(music.getPosition()).toBe(2)
  })

  it('sin internet o sin sonido en el móvil, la intro sigue igual', async () => {
    download.mockRejectedValue(new Error('Sin internet'))
    const offline = createIntroMusic(() => 2)
    offline.setOn(true)
    await settle()
    expect(offline.getPosition()).toBeNull()

    vi.stubGlobal('AudioContext', undefined)
    const silent = createIntroMusic(() => 2)
    expect(() => silent.setOn(true)).not.toThrow()
    expect(silent.getPosition()).toBeNull()
  })
})
