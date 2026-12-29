import { useEffect, useRef, useState } from 'react'
import eyes from '../../assets/intro/intro-eyes.webp'
import inside from '../../assets/intro/intro-inside.webp'
import shellBottom from '../../assets/intro/intro-shell-bottom.webp'
import shellTop from '../../assets/intro/intro-shell-top.webp'
import { prefersReducedMotion } from '../../hooks/prefersReducedMotion.ts'
import { useThemeColor } from '../../hooks/useThemeColor.ts'
import { BUTTON_PRESS_CLASS } from '../components/metadata.ts'
import { createIntro, INTRO_SKY_COLOR, TIMES } from '../intro/drawIntro.ts'
import type { Intro } from '../intro/drawIntro.ts'
import { createIntroMusic, INTRO_MUSIC_SECONDS } from '../intro/introMusic.ts'
import type { IntroMusic } from '../intro/introMusic.ts'

/** Si el móvil se atasca, la escena espera en vez de dar un salto. */
const MAX_STEP_SECONDS = 0.1

/** Lo que se pueden separar la escena y la música sin que se note. */
const MAX_DRIFT_SECONDS = 0.06

/** Un cuadrado de 3 × 3 píxeles de la letra, desplazado: con varios se hace un borde. */
function getShadowBlock(x: number, y: number, color: string): string[] {
  return [-1, 0, 1].flatMap((dx) =>
    [-1, 0, 1].map((dy) => `${(x + dx) / 16}em ${(y + dy) / 16}em 0 ${color}`),
  )
}

/** Borde y sombra del nombre. La sombra cae a la izquierda: la luna está a la derecha. */
const TITLE_SHADOW = [
  ...getShadowBlock(0, 0, '#3b2016'),
  ...getShadowBlock(-1, 1, '#141338'),
  ...getShadowBlock(-2, 2, '#141338'),
].join(', ')

async function loadImage(url: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}

export interface IntroScreenProps {
  /** Se llama una sola vez, al tocar para entrar en el juego. */
  onComplete: () => void
}

/**
 * La intro: el huevo rueda por la colina, se abre y salen el nombre del juego y «Toca
 * para empezar». Un toque en cualquier momento entra en el juego. Empieza en silencio:
 * la música suena si se toca su botón. Con «reducir movimiento», solo la imagen final.
 */
export function IntroScreen({ onComplete }: IntroScreenProps) {
  useThemeColor(INTRO_SKY_COLOR)

  const [still] = useState(prefersReducedMotion)
  const [titleShown, setTitleShown] = useState(false)
  const [musicOn, setMusicOn] = useState(false)
  const [musicOver, setMusicOver] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const musicRef = useRef<IntroMusic>(null)
  const completedRef = useRef(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (canvas === null) return
    let intro: Intro | null = null
    let time = still ? TIMES.end : 0
    let last: number | null = null
    let frame = 0
    let closed = false
    const music = createIntroMusic(() => time)
    musicRef.current = music

    function play(stamp: number) {
      const step = last === null ? 0 : (stamp - last) / 1000
      last = stamp
      time += Math.min(MAX_STEP_SECONDS, step)
      // Si suena, manda la música: la escena se pone por donde va ella.
      const heard = music.getPosition()
      if (heard !== null && Math.abs(heard - time) > MAX_DRIFT_SECONDS) {
        time = heard
      }
      intro?.draw(time)
      if (time >= TIMES.title) setTitleShown(true)
      if (time >= INTRO_MUSIC_SECONDS) setMusicOver(true)
      frame = requestAnimationFrame(play)
    }

    const observer = new ResizeObserver(() => {
      intro?.resize()
      intro?.draw(time)
    })

    async function open(target: HTMLCanvasElement) {
      try {
        const images = await Promise.all(
          [shellTop, shellBottom, inside, eyes].map(loadImage),
        )
        if (closed) return
        intro = createIntro(target, {
          shellTop: images[0],
          shellBottom: images[1],
          inside: images[2],
          eyes: images[3],
        })
        observer.observe(target)
      } catch {
        // Sin dibujos se ve el cielo liso, con el nombre: se puede entrar igual.
        if (!closed) setTitleShown(true)
        return
      }
      if (still) {
        intro.draw(time)
        setTitleShown(true)
      } else {
        frame = requestAnimationFrame(play)
      }
    }
    void open(canvas)

    return () => {
      closed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      music.finish()
    }
  }, [still])

  function toggleMusic() {
    musicRef.current?.setOn(!musicOn)
    setMusicOn(!musicOn)
  }

  function enter() {
    if (completedRef.current) return
    completedRef.current = true
    musicRef.current?.finish()
    onComplete()
  }

  return (
    <main className="@container-size relative mx-auto h-full w-full max-w-md overflow-hidden bg-[#1d1b47]">
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 h-full w-full"
      />

      <button
        type="button"
        aria-label={titleShown ? undefined : 'Saltar la intro'}
        onClick={enter}
        className="absolute inset-0 h-full w-full cursor-pointer text-center"
      >
        {titleShown && (
          <>
            <span
              className={`font-pixel-title absolute inset-x-0 top-[21.5%] text-[min(8.6cqw,5.2cqh)] leading-normal text-[#fbf0cb] ${still ? '' : 'animate-intro-title'}`}
              style={{ textShadow: TITLE_SHADOW }}
            >
              EggPocket
            </span>
            <span
              className={`font-pixel-body absolute inset-x-0 bottom-[9%] text-[max(24px,min(7cqw,4cqh))] leading-normal text-[#fbf7e9] [text-shadow:2px_2px_#10242c] ${still ? '' : 'animate-intro-start'}`}
            >
              Toca para empezar
            </span>
          </>
        )}
      </button>

      {/* Acompaña a la intro: si no se mueve o la música ya ha acabado, no hace nada. */}
      {!still && !musicOver && (
        <button
          type="button"
          aria-label="Música"
          aria-pressed={musicOn}
          onClick={toggleMusic}
          className={`absolute top-[calc(0.75rem+env(safe-area-inset-top)*1.4)] left-3 grid h-12 w-12 place-items-center text-[#fbf7e9] ${BUTTON_PRESS_CLASS}`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="h-[30px] w-[30px] drop-shadow-[1px_2px_0_#141338]"
          >
            <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />
            {musicOn ? (
              <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.3a8 8 0 0 1 0 11.4" />
            ) : (
              <path d="M3.5 3.5l17 17" />
            )}
          </svg>
        </button>
      )}
    </main>
  )
}
