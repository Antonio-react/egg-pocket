import musicUrl from '../../assets/intro/intro-music.m4a'

/** Lo que dura la música. */
export const INTRO_MUSIC_SECONDS = 9.5

/** Lo que tarda en apagarse al entrar en el juego: lo mismo que el fundido a negro. */
const FADE_OUT_SECONDS = 0.45

export interface IntroMusic {
  setOn: (on: boolean) => void
  /** Segundo por el que va, o `null` si no está sonando. */
  getPosition: () => number | null
  /** La apaga del todo, porque ya se entra en el juego. */
  finish: () => void
}

/**
 * La música de la intro. No se baja hasta que se activa, y entonces suena por donde va
 * la escena (`getTime`), no desde el principio.
 *
 * Usa Web Audio y no `<audio>`: ahí, Android no puede adelantarla hasta ese segundo si
 * el servidor no deja bajarla por trozos, y Cloudflare no deja.
 */
export function createIntroMusic(getTime: () => number): IntroMusic {
  let context: AudioContext | null = null
  let volume: GainNode | null = null
  let music: AudioBuffer | null = null
  let loading = false
  let playing: AudioBufferSourceNode | null = null
  /** Momento del reloj del sonido en el que habría empezado desde el principio. */
  let origin = 0
  let on = false

  function stop() {
    playing?.stop()
    playing = null
  }

  function getPosition(): number | null {
    if (context === null || playing === null) return null
    const position = context.currentTime - origin
    return position < INTRO_MUSIC_SECONDS ? position : null
  }

  function start() {
    stop()
    const at = getTime()
    if (!on || context === null || volume === null || music === null) return
    if (context.state !== 'running' || at >= music.duration) return
    playing = context.createBufferSource()
    playing.buffer = music
    playing.connect(volume)
    playing.start(0, at)
    origin = context.currentTime - at
  }

  /** Si falla, la intro sigue sin música, y al volver a encenderla se intenta otra vez. */
  async function load(audio: AudioContext) {
    if (loading || music !== null) return
    loading = true
    try {
      const response = await fetch(musicUrl)
      music = await audio.decodeAudioData(await response.arrayBuffer())
      start()
    } catch {
      music = null
    } finally {
      loading = false
    }
  }

  /** Con el juego en segundo plano, la escena se para: la música también. */
  function handleVisibility() {
    if (document.hidden) void context?.suspend()
    else if (on) void context?.resume()
  }

  return {
    getPosition,
    setOn(next) {
      on = next
      if (!on) return stop()
      if (context === null) {
        if (typeof AudioContext === 'undefined') return
        // Se crea al tocar el botón: antes, el móvil no deja que suene nada.
        context = new AudioContext()
        volume = context.createGain()
        volume.connect(context.destination)
        document.addEventListener('visibilitychange', handleVisibility)
      }
      void load(context)
      void context.resume().then(start, () => {})
    },
    finish() {
      on = false
      document.removeEventListener('visibilitychange', handleVisibility)
      if (context === null || volume === null) return
      const audio = context
      context = null
      const now = audio.currentTime
      volume.gain.setValueAtTime(1, now)
      volume.gain.linearRampToValueAtTime(0, now + FADE_OUT_SECONDS)
      window.setTimeout(() => void audio.close(), FADE_OUT_SECONDS * 1000)
    },
  }
}
