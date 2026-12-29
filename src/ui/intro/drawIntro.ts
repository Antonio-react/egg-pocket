/**
 * La intro del juego, dibujada por código (#93). `draw(t)` pinta la escena en el
 * segundo `t`. Todo se calcula a partir del ancho y el alto: en los móviles más altos
 * hay más cielo y más hierba. Para cambiar el ritmo, se tocan los tiempos de `TIMES`.
 */
import {
  BOX,
  CLOSED,
  CRACK,
  createRoll,
  createSpots3d,
  crestAt,
  EGG,
  EGG_OUTLINE,
  FALLEN,
  HINGE,
  LEAN,
  LOWER_SPOTS,
  meadowAt,
  PATH,
  pathAt,
  rimPoint,
  support,
  TOP,
  UPPER_SPOTS,
} from './egg.ts'
import type { Spot } from './egg.ts'
import {
  clamp,
  createRandom,
  during,
  easeOutBack,
  lerp,
  smooth,
  spinRight,
  STILL,
  TAU,
} from './math.ts'
import type { Turn } from './math.ts'

/** El azul marino de la pantalla de carga, para que se vea todo seguido. */
export const INTRO_SKY_COLOR = '#1d1b47'

/** Píxeles del dibujo por cada px de pantalla: con más, se nota poco y va más lenta. */
const MAX_DENSITY = 2.5

/** En qué segundo pasa cada cosa. Si se cambian, la música deja de cuadrar. */
export const TIMES = {
  cameraDown: [0.3, 1.6],
  gust: [1, 3.4],
  roll: [1.55, 3.45],
  stand: [3.85, 4.15],
  crack: [4.75, 5.2],
  light: [5.05, 5.55],
  open: [5.5, 5.95],
  eyes: [5.85, 6.1],
  blink: [6.75, 6.98],
  title: 6.5,
  end: 7.6,
} as const

/** Alto en píxeles al que se pinta cada mata: el de la más grande, para que no salga borrosa. */
const STAMP = 30
/** Lo mismo para las hojas que lleva el viento. */
const LEAF = 17

/** Las piezas del huevo abierto, recortadas del icono del juego. */
export interface IntroImages {
  shellTop: CanvasImageSource
  shellBottom: CanvasImageSource
  inside: CanvasImageSource
  eyes: CanvasImageSource
}

export interface Intro {
  draw: (t: number) => void
  /** Vuelve a preparar la escena cuando cambia el tamaño de la pantalla. */
  resize: () => void
}

type Line = (x: number) => number
type Stamp = () => void
type SpotPath = readonly [fill: string, stroke: string, path: Path2D]
type TuftLayer = 'crest' | 'slope' | 'meadowEdge' | 'meadow' | 'egg'

interface Tuft {
  layer: TuftLayer
  x: number
  y: number
  size: number
  seed: number
}

interface Turf {
  seed: number
  blades: number
  patches: number
  light: string[]
  dark: string[]
}

interface Leaf {
  size: number
  light: boolean
}

interface MovingEgg {
  x: number
  y: number
  size: number
  turn: Turn
  angle: number
}

function getContext(
  canvas: HTMLCanvasElement,
  options?: CanvasRenderingContext2DSettings,
): CanvasRenderingContext2D {
  const context = canvas.getContext('2d', options)
  if (context === null)
    throw new Error('Este navegador no puede dibujar la intro')
  return context
}

const toPath = ([fill, stroke, outline]: Spot): SpotPath => [
  fill,
  stroke,
  new Path2D(outline),
]

export function createIntro(
  canvas: HTMLCanvasElement,
  images: IntroImages,
): Intro {
  const screen = getContext(canvas, { alpha: false })
  const eggPath = new Path2D(EGG_OUTLINE)
  const lowerSpots = LOWER_SPOTS.map(toPath)
  const upperSpots = UPPER_SPOTS.map(toPath)
  const spots3d = createSpots3d()
  const roll = createRoll()
  // Casi siempre es la pantalla; al preparar una pieza, es la lámina de esa pieza.
  let ctx = screen
  let dpr = 1
  let W = 0
  let H = 0
  let unit = 1
  let scene: ReturnType<typeof buildScene>
  let sheets: ReturnType<typeof buildSheets>

  const golden = document.createElement('canvas')
  golden.width = BOX.w
  golden.height = BOX.h
  {
    const g = getContext(golden)
    g.drawImage(images.inside, 0, 0, BOX.w, BOX.h)
    g.globalCompositeOperation = 'source-in'
    const light = g.createRadialGradient(270, 360, 20, 270, 340, 270)
    light.addColorStop(0, '#fff3c9')
    light.addColorStop(0.45, '#fbcf72')
    light.addColorStop(1, '#c9742e')
    g.fillStyle = light
    g.fillRect(0, 0, BOX.w, BOX.h)
  }

  function resize() {
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    const density = Math.min(MAX_DENSITY, window.devicePixelRatio || 1)
    // Al quitarla de la página mide 0: ahí no cabe nada y no hay nada que preparar.
    if (width === 0 || height === 0) return
    if (width === W && height === H && density === dpr) return
    dpr = density
    W = width
    H = height
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    unit = Math.min(W / 440, H / 720)
    scene = buildScene()
    sheets = buildSheets()
  }

  /** Como `sheet`, para lo que se repite: no mira si se sale de la pantalla. */
  function stamp(
    x: number,
    y: number,
    w: number,
    h: number,
    paint: () => void,
  ) {
    const image = paintOnce(x, y, w, h, paint)
    return () =>
      ctx.drawImage(image, x, y, image.width / dpr, image.height / dpr)
  }

  /** Pinta algo una sola vez en una lámina aparte. Después solo se mueve, que es mucho más barato. */
  function paintOnce(
    x: number,
    y: number,
    w: number,
    h: number,
    paint: () => void,
  ) {
    const image = document.createElement('canvas')
    image.width = Math.ceil(w * dpr)
    image.height = Math.ceil(h * dpr)
    ctx = getContext(image)
    ctx.scale(dpr, dpr)
    ctx.translate(-x, -y)
    paint()
    ctx = screen
    return image
  }

  function sheet(
    x: number,
    y: number,
    w: number,
    h: number,
    paint: () => void,
  ) {
    const image = paintOnce(x, y, w, h, paint)
    return (dx = 0, dy = 0) => {
      if (y + dy < H && y + dy + h > 0)
        ctx.drawImage(
          image,
          x + dx,
          y + dy,
          image.width / dpr,
          image.height / dpr,
        )
    }
  }

  function buildSheets() {
    const u = unit
    const { crest, meadow } = scene
    const cloud = (size: number, dark: string, light: string) =>
      sheet(-2.1 * size, -1.4 * size, 4.4 * size, 1.9 * size, () =>
        drawCloud(0, 0, size, dark, light),
      )
    const top = Math.floor(Math.min(crest(0), crest(W * 0.12)) - 12 * u)
    const low = Math.floor(meadow(W / 2) - 12 * u)
    const bushTop = Math.floor(crest(W * 0.68) - 60 * u)
    return {
      moon: sheet(-100 * u, -100 * u, 200 * u, 200 * u, () => drawMoon()),
      clouds: [
        cloud(44 * u, '#4a659c', '#7d97c8'),
        cloud(54 * u, '#5a76ac', '#8fa8d4'),
        cloud(48 * u, '#5a76ac', '#8fa8d4'),
        cloud(58 * u, '#54709f', '#86a0cb'),
      ],
      bushes: sheet(0, bushTop, W, H - bushTop, () => {
        drawBush(W * 0.93, crest(W * 0.93) - 4 * u, 52 * u, [
          '#17424a',
          '#1d4f52',
        ])
        drawBush(W * 0.68, crest(W * 0.68) + 6 * u, 33 * u, [
          '#164048',
          '#1b4b4f',
        ])
      }),
      hill: sheet(0, top, W, H - top, () => {
        fillGround(crest, ['#34705a', '#21544d', '#173d41'], '#86c06f', 6 * u)
        drawTurf(crest, H * 0.8, {
          seed: 11,
          blades: 620,
          patches: 26,
          light: ['#4d9068', '#5ea172', '#3f8060'],
          dark: ['#17423f', '#1b4a45'],
        })
      }),
      meadow: sheet(0, low, W, H - low, () => {
        fillGround(meadow, ['#3a7a59', '#215249', '#14343b'], '#93c976', 7 * u)
        drawTurf(meadow, H, {
          seed: 23,
          blades: 460,
          patches: 20,
          light: ['#5a9d6c', '#6aae76', '#468762'],
          dark: ['#184440', '#1c4c45'],
        })
      }),
      // La mata grande que asoma por la derecha.
      plant: stamp(-W * 0.24, -W * 0.26, W * 0.48, W * 0.26, () => {
        drawTuft(0, 0, W * 0.2, '#28604f', 0.05, 5, 7)
        drawTuft(-W * 0.03, 0, W * 0.13, '#3b7d5e', -0.12, 8, 6)
      }),
      grass: Object.fromEntries(
        Object.entries({
          crest: '#3d7a58',
          slope: '#173f42',
          meadowEdge: '#3f7d58',
          meadow: '#1a4645',
          egg: '#1c4b45',
        }).map(([layer, color]) => [
          layer,
          [0, 1, 2, 3].map((seed) =>
            stamp(-STAMP * 1.1, -STAMP * 1.2, STAMP * 2.2, STAMP * 1.25, () =>
              drawTuft(0, 0, STAMP, color, 0, seed * 1.7 + 0.4),
            ),
          ),
        ]),
      ),
      // Las tres matas oscuras de las esquinas: dónde va cada una y su dibujo.
      corners: [
        [0.05, 0.4, 1],
        [0.17, 0.3, 2],
        [0.29, 0.18, 3],
      ].map(([dx, size, seed]) => {
        const s = size * W
        return {
          dx,
          tuft: stamp(-s * 1.1, -s * 1.2, s * 2.2, s * 1.2, () =>
            drawTuft(0, 0, s, '#0f2a33', 0, seed, 6),
          ),
        }
      }),
      leaves: ['#558f56', '#7fb368'].map((color) =>
        stamp(-1.4 * LEAF, -0.6 * LEAF, 2.8 * LEAF, 1.2 * LEAF, () => {
          ctx.scale(LEAF, LEAF)
          drawLeaf(color)
        }),
      ),
      star: stamp(-4, -4, 8, 8, () => {
        ctx.fillStyle = '#fffbe6'
        ctx.beginPath()
        ctx.arc(0, 0, 3, 0, TAU)
        ctx.fill()
      }),
      cross: stamp(-10, -10, 20, 20, () => {
        ctx.fillStyle = '#fffbe6'
        ctx.beginPath()
        ctx.moveTo(0, -10)
        for (const [x, y] of [
          [10, 0],
          [0, 10],
          [-10, 0],
          [0, -10],
        ])
          ctx.quadraticCurveTo(0, 0, x, y)
        ctx.fill()
      }),
      firefly: stamp(-10, -10, 20, 20, () => {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 10)
        g.addColorStop(0, 'rgba(255,232,150,1)')
        g.addColorStop(0.25, 'rgba(255,214,120,.45)')
        g.addColorStop(1, 'rgba(255,200,90,0)')
        ctx.fillStyle = g
        ctx.fillRect(-10, -10, 20, 20)
      }),
    }
  }

  /** Lo que no cambia con el tiempo: dónde va cada estrella, nube y mata de hierba. */
  function buildScene() {
    const rnd = createRandom(93)
    const eggWidth = Math.min(W * 0.6, H * 0.32)
    const ground = H * 0.755
    const stars = Array.from({ length: Math.round((W * H) / 1500) }, () => ({
      x: rnd() * W,
      y: -0.6 * H + rnd() * 1.6 * H,
      r: (0.55 + rnd() ** 3 * 1.2) * unit,
      phase: rnd() * TAU,
      cross: rnd() < 0.05,
    }))
    const crest = (x: number) => H * crestAt(x / W)
    const meadow = (x: number) => meadowAt(x, W, H, eggWidth)
    const tufts: Tuft[] = []
    for (let x = -8; x < W + 8; x += (7 + rnd() * 9) * unit) {
      tufts.push({
        layer: 'crest',
        x,
        y: crest(x) + 2,
        size: (7 + rnd() * 8) * unit,
        seed: rnd() * 99,
      })
    }
    for (let i = 0; i < 26; i++) {
      const x = rnd() * W
      const top = crest(x) + 18 * unit
      const y = lerp(top, meadow(x), rnd())
      tufts.push({
        layer: 'slope',
        x,
        y,
        size: (6 + rnd() * 9) * unit,
        seed: rnd() * 99,
      })
    }
    for (let x = -8; x < W + 8; x += (8 + rnd() * 10) * unit) {
      tufts.push({
        layer: 'meadowEdge',
        x,
        y: meadow(x) + 2,
        size: (7 + rnd() * 9) * unit,
        seed: rnd() * 99,
      })
    }
    for (let i = 0; i < 30; i++) {
      const x = rnd() * W
      const y = lerp(meadow(x) + 14 * unit, H, rnd() ** 1.2)
      tufts.push({
        layer: 'meadow',
        x,
        y,
        size: (9 + rnd() * 11) * unit,
        seed: rnd() * 99,
      })
    }
    const start = { x: W * 0.2, size: eggWidth * PATH[0][3] }
    return {
      stars,
      crest,
      meadow,
      tufts,
      eggWidth,
      ground,
      start,
      // Las que se lleva la ráfaga, de lado a lado.
      leaves: Array.from({ length: 13 }, () => ({
        delay: rnd() * 2.3,
        y: 0.12 + rnd() * 0.55,
        speed: 0.25 + rnd() * 0.2,
        size: (8 + rnd() * 5) * unit,
        phase: rnd() * TAU,
        light: rnd() < 0.5,
      })),
      // Las que caen al pasarse el aire, por delante del huevo, y se quedan en el césped:
      // [cuándo sale, cuánto tarda, x de salida, x de llegada, y de llegada, tamaño].
      landingLeaves: [
        [2.9, 2.6, 0.18, 0.13, 0.805, 13],
        [3.3, 2.4, 0.3, 0.37, 0.82, 16],
        [3.9, 2.8, 0.98, 0.87, 0.815, 13],
        [4.5, 3, -0.08, 0.22, 0.85, 17],
        [5.2, 2.9, 0.78, 0.76, 0.845, 14],
        [6, 3, 1.02, 0.92, 0.88, 16],
        [6.8, 3.2, -0.05, 0.08, 0.885, 15],
      ].map(([delay, long, from, to, y, size], i) => ({
        delay,
        long,
        from,
        to,
        y,
        size: size * unit,
        phase: i * 1.9,
        light: i % 3 !== 1,
      })),
      // Las que caen despacio de arriba abajo. Al llegar abajo vuelven a empezar, así nunca se acaban.
      fallingLeaves: Array.from({ length: 7 }, (_, i) => ({
        delay: 1.2 + i * 1.05 + rnd() * 0.3,
        x: ((i * 0.38) % 1) * 0.95 - 0.12,
        drift: 0.05 + rnd() * 0.05,
        size: (8 + rnd() * 5) * unit,
        phase: rnd() * TAU,
        light: rnd() < 0.5,
      })),
      fireflies: Array.from({ length: 11 }, (_, i) => ({
        x: (i % 2 ? rnd() * 0.17 : 0.83 + rnd() * 0.17) * W,
        y: lerp(H * 0.56, H * 0.97, rnd()),
        r: (1.2 + rnd() * 1.4) * unit * (i < 3 ? 1.5 : 1),
        phase: rnd() * TAU,
        speed: 0.5 + rnd() * 0.6,
      })),
    }
  }

  // --- Piezas del paisaje ---
  function drawSky(up: number) {
    const g = ctx.createLinearGradient(0, -up * 0.35, 0, H * 0.78)
    g.addColorStop(0, '#1d1b47')
    g.addColorStop(0.35, '#202a5e')
    g.addColorStop(0.72, '#27497f')
    g.addColorStop(1, '#2f6596')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
    // Arriba del todo, siempre el mismo color: es el que lleva la franja de la hora.
    const top = ctx.createLinearGradient(0, 0, 0, H * 0.12)
    top.addColorStop(0, INTRO_SKY_COLOR)
    top.addColorStop(1, `${INTRO_SKY_COLOR}00`)
    ctx.fillStyle = top
    ctx.fillRect(0, 0, W, H * 0.12)
  }

  function drawStars(t: number, up: number, alpha: number) {
    const { star, cross } = sheets
    for (const s of scene.stars) {
      const y = s.y + H * 0.32 - up * 0.3
      if (y < -5 || y > H * 0.72) continue
      ctx.globalAlpha =
        alpha *
        (0.68 + 0.32 * Math.sin(t * 1.8 + s.phase)) *
        clamp(1.25 - y / (H * 0.72))
      const k = s.cross ? (s.r * 3.4) / 10 : s.r / 3
      ctx.save()
      ctx.transform(k, 0, 0, k, s.x, y)
      if (s.cross) cross()
      else star()
      ctx.restore()
    }
    ctx.globalAlpha = 1
  }

  function drawMoon() {
    const r = 37 * unit
    ctx.save()
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.6)
    for (let k = 0; k <= 6; k++)
      glow.addColorStop(
        k / 6,
        `rgba(255,241,196,${0.2 * (1 - (k / 6) ** 2) ** 2})`,
      )
    ctx.fillStyle = glow
    ctx.fillRect(-r * 2.6, -r * 2.6, r * 5.2, r * 5.2)
    ctx.rotate(0.72)
    ctx.beginPath()
    ctx.arc(0, 0, r, -2.118, 2.118)
    ctx.arc(-r * 0.42, 0, r * 0.86, 1.687, -1.687, true)
    ctx.closePath()
    ctx.shadowColor = '#fff1c4'
    ctx.shadowBlur = 14 * unit
    ctx.fillStyle = '#fbf0cb'
    ctx.fill()
    ctx.restore()
  }

  function drawCloud(
    x: number,
    y: number,
    size: number,
    dark: string,
    light: string,
  ) {
    const puffs = [
      [-1.5, 0.05, 0.42],
      [-0.95, -0.22, 0.58],
      [-0.25, -0.5, 0.78],
      [0.55, -0.3, 0.66],
      [1.2, -0.05, 0.48],
      [1.75, 0.1, 0.32],
    ]
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(size, size)
    for (const { color, dy } of [
      { color: light, dy: 0 },
      { color: dark, dy: 0.13 },
    ]) {
      const fade = ctx.createLinearGradient(0, -1.2, 0, 0.36)
      fade.addColorStop(0, color)
      fade.addColorStop(0.68, color)
      fade.addColorStop(1, `${color}00`)
      ctx.fillStyle = fade
      ctx.save()
      ctx.beginPath()
      ctx.rect(-3, -2, 6, 2.36)
      ctx.clip()
      ctx.beginPath()
      for (const [px, py, r] of puffs) {
        ctx.moveTo(px + r, py + dy)
        ctx.arc(px, py + dy, r, 0, TAU)
      }
      ctx.fill()
      ctx.restore()
    }
    ctx.restore()
  }

  function drawBush(x: number, y: number, size: number, colors: string[]) {
    const puffs = [
      [-1.3, 0.1, 0.55],
      [-0.65, -0.32, 0.62],
      [0.05, -0.62, 0.7],
      [0.75, -0.4, 0.66],
      [1.4, 0, 0.6],
      [-1.1, 0.8, 0.8],
      [0, 0.6, 1],
      [1.2, 0.8, 0.8],
      [0, 1.6, 1.4],
    ]
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(size, size)
    colors.forEach((color, k) => {
      ctx.fillStyle = color
      ctx.beginPath()
      for (const [px, py, r] of puffs) {
        // Bordes con hojas: un círculo de picos redondos.
        for (let i = 0; i <= 14; i++) {
          const a = (i / 14) * TAU
          const cx = px + k * 0.03 + Math.cos(a) * r * (0.92 - k * 0.2)
          const cy = py + k * 0.2 + Math.sin(a) * r * (0.92 - k * 0.2)
          ctx.moveTo(cx + r * 0.2, cy)
          ctx.arc(cx, cy, r * 0.2, 0, TAU)
        }
        ctx.moveTo(px + r, py + k * 0.2)
        ctx.arc(px + k * 0.03, py + k * 0.2, r * (0.95 - k * 0.2), 0, TAU)
      }
      ctx.fill()
    })
    ctx.restore()
  }

  function drawTuft(
    x: number,
    y: number,
    size: number,
    color: string,
    sway: number,
    seed: number,
    blades = 5,
  ) {
    ctx.fillStyle = color
    ctx.beginPath()
    for (let i = 0; i < blades; i++) {
      const p = blades === 1 ? 0 : (i / (blades - 1)) * 2 - 1
      const tall =
        size *
        (1 - 0.42 * Math.abs(p)) *
        (0.85 + 0.25 * Math.sin(seed * 7 + i * 2.3))
      const bx = x + p * size * 0.42
      const tx = bx + p * size * 0.5 + sway * tall
      const w = size * 0.1
      ctx.moveTo(bx - w, y)
      ctx.quadraticCurveTo(
        bx - w * 0.4 + sway * tall * 0.25,
        y - tall * 0.55,
        tx,
        y - tall,
      )
      ctx.quadraticCurveTo(
        bx + w * 1.2 + sway * tall * 0.35,
        y - tall * 0.5,
        bx + w,
        y,
      )
    }
    ctx.fill()
  }

  /** Cuánto inclina el viento la hierba en cada sitio. */
  const windAt = (t: number, x: number) => {
    const gust =
      smooth(during(t, [TIMES.gust[0], TIMES.gust[0] + 0.5])) *
      (1 - smooth(during(t, [TIMES.gust[1] - 0.6, TIMES.gust[1] + 0.5])))
    return (
      0.07 * Math.sin(t * 1.6 + x * 0.02) +
      gust * (0.5 + 0.22 * Math.sin(t * 11 - x * 0.035))
    )
  }

  function fillGround(
    line: Line,
    colors: string[],
    rim: string,
    rimWidth: number,
  ) {
    ctx.beginPath()
    ctx.moveTo(-20, H * 2)
    for (let x = -20; x <= W + 20; x += 8) ctx.lineTo(x, line(x))
    ctx.lineTo(W + 20, H * 2)
    ctx.closePath()
    const top = Math.min(line(0), line(W * 0.12), line(W / 2))
    const g = ctx.createLinearGradient(0, top, 0, top + H * 0.36)
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c))
    ctx.fillStyle = g
    ctx.fill()
    // Luz de la luna en el borde, que se va apagando hacia dentro.
    ctx.save()
    ctx.clip()
    for (let k = 0; k < 9; k++) {
      ctx.strokeStyle = rim
      ctx.globalAlpha = 0.085
      ctx.lineWidth = rimWidth * 0.5 * (k + 1)
      ctx.beginPath()
      for (let x = -20; x <= W + 20; x += 8) ctx.lineTo(x, line(x))
      ctx.stroke()
    }
    ctx.restore()
  }

  /** Estampa una mata ya pintada, inclinada según el viento. */
  function stampTuft(
    stamps: Stamp[],
    x: number,
    y: number,
    size: number,
    sway: number,
    seed: number,
  ) {
    const k = size / STAMP
    ctx.save()
    ctx.transform(k, 0, -sway * k, k, x, y)
    stamps[Math.floor(Math.abs(seed)) % stamps.length]()
    ctx.restore()
  }

  /** Césped pintado una sola vez: manchas de luz, briznas de lejos a cerca y alguna flor. */
  function drawTurf(
    line: Line,
    bottom: number,
    { seed, blades, patches, light, dark }: Turf,
  ) {
    const rnd = createRandom(seed)
    const place = (margin: number) => {
      const x = rnd() * W
      const top = line(x) + margin
      const p = rnd() ** 1.15
      const y = lerp(top, bottom, p)
      // De lejos, más pequeño.
      return { x, y, near: 0.55 + 0.75 * clamp((y - line(x)) / (H * 0.32)) }
    }
    for (let i = 0; i < patches; i++) {
      const { x, y, near } = place(22 * unit)
      const wide = (46 + rnd() * 70) * unit * near
      const color = rnd() < 0.6 ? light[0] : dark[0]
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(1, 0.17)
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, wide)
      g.addColorStop(0, `${color}99`)
      g.addColorStop(1, `${color}00`)
      ctx.fillStyle = g
      ctx.fillRect(-wide, -wide, wide * 2, wide * 2)
      ctx.restore()
    }
    const tufts = Array.from({ length: Math.round(blades / 5) }, () => {
      const heart = place(9 * unit)
      const tone = rnd()
      return Array.from({ length: 5 }, (_, i) => ({
        near: heart.near,
        x: heart.x + (i - 2 + rnd()) * 9 * heart.near * unit,
        y: heart.y + (rnd() - 0.5) * 5 * heart.near * unit,
        size: 7 + rnd() * 7,
        tone,
        lean: (rnd() - 0.35) * 0.8,
        seed: rnd() * 99,
      }))
    }).flat()
    tufts.sort((a, b) => a.y - b.y)
    for (const g of tufts) {
      const tones = g.tone < 0.66 ? light : dark
      ctx.globalAlpha = 0.22 + 0.3 * ((g.tone * 7) % 1)
      drawTuft(
        g.x,
        g.y,
        g.size * g.near * unit,
        tones[Math.floor(g.seed) % tones.length],
        g.lean,
        g.seed,
        4 + (Math.floor(g.seed) % 4),
      )
    }
    for (let i = 0; i < 4; i++) {
      const { x, y, near } = place(30 * unit)
      for (let k = 0; k < 4; k++) {
        ctx.globalAlpha = 0.75
        ctx.fillStyle = k % 2 ? '#cfc3df' : '#a99cc4'
        ctx.beginPath()
        ctx.ellipse(
          x + (k * 6 - 9 + rnd() * 3) * near * unit,
          y + (rnd() - 0.5) * 6 * near * unit,
          2.2 * near * unit,
          1.5 * near * unit,
          0,
          0,
          TAU,
        )
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1
  }

  function drawTufts(layer: TuftLayer, t: number) {
    const stamps = sheets.grass[layer]
    for (const g of scene.tufts) {
      if (g.layer === layer)
        stampTuft(stamps, g.x, g.y, g.size, windAt(t, g.x), g.seed)
    }
  }

  // --- El huevo ---
  function eggAt(t: number): MovingEgg {
    const { start, eggWidth, ground } = scene
    if (t < TIMES.roll[0]) {
      // El aire lo tambalea cada vez más, hasta que se cae.
      const w = during(t, [TIMES.gust[0], TIMES.roll[0]])
      const angle = Math.sin(w * Math.PI * 2.5) * LEAN * smooth(w)
      return {
        x: start.x + angle * 0.4 * start.size,
        y: scene.crest(start.x) + start.size * 0.1,
        size: start.size,
        turn: spinRight(angle - LEAN, roll[0]),
        angle,
      }
    }
    if (t < TIMES.roll[1]) {
      const p = during(t, TIMES.roll)
      const at = p * (roll.length - 1)
      const i = Math.min(roll.length - 2, Math.floor(at))
      // Entre dos giros guardados muy parecidos basta con la media.
      const turn = roll[i].map((v, k) => lerp(v, roll[i + 1][k], at - i))
      return { ...pathAt(p, W, H, eggWidth), turn, angle: 0 }
    }
    // Se ha pasado de largo: vuelve y se queda de pie balanceándose, como un tentetieso.
    const after = t - TIMES.roll[1]
    const calm = 1 - smooth(during(t, [TIMES.crack[0] - 0.5, TIMES.light[0]]))
    const angle =
      FALLEN *
      Math.exp(-2.1 * after) *
      (Math.cos(4.8 * after) + (2.1 / 4.8) * Math.sin(4.8 * after)) *
      calm
    return {
      x: W / 2 + angle * 0.5 * eggWidth,
      y: ground,
      size: eggWidth,
      turn: spinRight(angle, STILL),
      angle,
    }
  }

  /** El temblor de antes de abrirse. */
  const shake = (t: number) => {
    const p = during(t, [TIMES.crack[0] - 0.1, TIMES.open[0]])
    return p > 0 && p < 1 ? Math.sin(t * 62) * 0.02 * Math.sin(p * Math.PI) : 0
  }

  function drawShading() {
    // La luz no gira con el huevo: siempre le da desde arriba a la derecha, donde está la luna.
    ctx.save()
    ctx.scale(-1, 1)
    ctx.globalCompositeOperation = 'multiply'
    ctx.fillStyle = '#ead8c5'
    ctx.beginPath()
    ctx.rect(-600, -600, 1200, 1200)
    ctx.ellipse(-26, -96, 268, 282, -0.12, 0, TAU)
    ctx.fill('evenodd')
    const edge = ctx.createRadialGradient(-30, -40, 190, -10, -20, 330)
    edge.addColorStop(0, '#fff')
    edge.addColorStop(1, '#ecdbc6')
    ctx.fillStyle = edge
    ctx.fillRect(-600, -600, 1200, 1200)
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = 'rgba(255,255,255,.5)'
    ctx.beginPath()
    ctx.ellipse(-56, -222, 30, 56, 0.95, 0, TAU)
    ctx.fill()
    ctx.restore()
  }

  /** El filo de luz: la luna está detrás, así que solo roza el borde de arriba a la derecha. */
  function drawRim(shell: Path2D, cx: number, cy: number, angle: number) {
    const x = 0.78 * Math.cos(angle) + 0.62 * Math.sin(angle)
    const y = 0.78 * Math.sin(angle) - 0.62 * Math.cos(angle)
    const g = ctx.createLinearGradient(
      cx + x * 130,
      cy + y * 130,
      cx + x * 270,
      cy + y * 270,
    )
    g.addColorStop(0, 'rgba(255,255,255,0)')
    g.addColorStop(1, 'rgba(255,255,255,.85)')
    ctx.strokeStyle = g
    ctx.lineWidth = 34
    ctx.stroke(shell)
  }

  function applyClosed(p: number) {
    const k = 1 - p
    ctx.translate(HINGE.x + CLOSED.x * k, HINGE.y + CLOSED.y * k)
    ctx.rotate(CLOSED.angle * k)
    ctx.translate(-HINGE.x, -HINGE.y)
  }

  function drawSpots(spots: SpotPath[]) {
    ctx.lineWidth = 3.5
    for (const [fill, stroke, path] of spots) {
      ctx.fillStyle = fill
      ctx.strokeStyle = stroke
      ctx.fill(path)
      ctx.stroke(path)
    }
  }

  function drawWholeEgg(t: number, angle: number) {
    ctx.save()
    ctx.fillStyle = '#fcf4d9'
    ctx.fill(eggPath)
    ctx.save()
    ctx.clip(eggPath)
    drawSpots(lowerSpots)
    ctx.save()
    applyClosed(0)
    drawSpots(upperSpots)
    ctx.restore()
    ctx.save()
    ctx.save()
    ctx.translate(EGG.cx, EGG.cy)
    ctx.rotate(-angle)
    drawShading()
    ctx.restore()
    drawRim(eggPath, EGG.cx, EGG.cy, -angle)
    ctx.restore()
    drawRim(eggPath, EGG.cx, EGG.cy, -angle)
    ctx.restore()
    ctx.strokeStyle = '#3b2016'
    ctx.lineWidth = 6
    ctx.stroke(eggPath)
    drawCrack(t)
    ctx.restore()
  }

  /** El huevo entero con cualquier giro. El dibujo ya está centrado en el huevo. */
  function drawRollingEgg(turn: Turn) {
    const rim = Array.from({ length: 72 }, (_, i) =>
      rimPoint(turn, Math.cos((i / 72) * TAU), Math.sin((i / 72) * TAU)),
    )
    const shell = new Path2D()
    rim.forEach((p, i) => {
      const next = rim[(i + 1) % rim.length]
      const middle = [(p.x + next.x) / 2, (p.y + next.y) / 2]
      if (i === 0)
        shell.moveTo(
          (rim[rim.length - 1].x + p.x) / 2,
          (rim[rim.length - 1].y + p.y) / 2,
        )
      shell.quadraticCurveTo(p.x, p.y, middle[0], middle[1])
    })
    shell.closePath()
    ctx.save()
    ctx.fillStyle = '#fcf4d9'
    ctx.fill(shell)
    ctx.save()
    ctx.clip(shell)
    ctx.lineWidth = 3.5
    for (const { fill, stroke, points } of spots3d) {
      let seen = false
      const flat = points.map(({ p, n }) => {
        if (turn[6] * n[0] + turn[7] * n[1] + turn[8] * n[2] > 0) {
          seen = true
          return [
            turn[0] * p[0] + turn[1] * p[1] + turn[2] * p[2],
            turn[3] * p[0] + turn[4] * p[1] + turn[5] * p[2],
          ]
        }
        // Lo que ya da la vuelta por detrás se queda en el borde.
        const nx = turn[0] * n[0] + turn[1] * n[1] + turn[2] * n[2]
        const ny = turn[3] * n[0] + turn[4] * n[1] + turn[5] * n[2]
        const long = Math.hypot(nx, ny) || 1
        const edge = rimPoint(turn, nx / long, ny / long)
        return [edge.x + (nx / long) * 6, edge.y + (ny / long) * 6]
      })
      if (!seen) continue
      ctx.beginPath()
      flat.forEach(([x, y]) => ctx.lineTo(x, y))
      ctx.closePath()
      ctx.fillStyle = fill
      ctx.strokeStyle = stroke
      ctx.fill()
      ctx.stroke()
    }
    drawShading()
    drawRim(shell, 0, 0, 0)
    ctx.restore()
    ctx.strokeStyle = '#3b2016'
    ctx.lineWidth = 6
    ctx.stroke(shell)
    ctx.restore()
  }

  function drawCrack(t: number) {
    const p = during(t, TIMES.crack)
    if (p <= 0) return
    const light = smooth(during(t, TIMES.light))
    ctx.save()
    ctx.clip(eggPath)
    ctx.lineJoin = 'round'
    const reach = 20 + smooth(p) * 290
    ctx.beginPath()
    ctx.rect(552 - reach, 200, reach * 2, 700)
    ctx.clip()
    const line = () => {
      // Empieza en medio y corre hacia los dos lados.
      ctx.beginPath()
      CRACK.forEach(([x, y], i) => {
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      if (p > 0.55) {
        ctx.moveTo(622, 597)
        ctx.lineTo(630, 628)
        ctx.lineTo(648, 650)
        ctx.lineTo(647, 680)
        ctx.moveTo(562, 563)
        ctx.lineTo(556, 520)
        ctx.lineTo(540, 500)
        ctx.moveTo(556, 520)
        ctx.lineTo(572, 498)
      }
      ctx.stroke()
    }
    if (light > 0) {
      for (let k = 0; k < 9; k++) {
        ctx.lineWidth = (96 - k * 10) * light
        ctx.strokeStyle = `rgba(255,186,84,${0.075 * light})`
        line()
      }
    }
    ctx.lineWidth = 5 + light * 9
    ctx.strokeStyle = '#3b2016'
    line()
    if (light > 0) {
      ctx.lineWidth = light * 9
      ctx.strokeStyle = '#ffe9a0'
      line()
    }
    ctx.restore()
  }

  const drawPiece = (image: CanvasImageSource) =>
    ctx.drawImage(image, BOX.x, BOX.y, BOX.w, BOX.h)

  function drawOpenEgg(t: number) {
    const p = during(t, TIMES.open)
    const lift = easeOutBack(p)
    ctx.save()
    // El interior se abre a la vez que sube la cáscara.
    ctx.translate(0, 602)
    ctx.scale(1, lerp(0.62, 1, clamp(lift)))
    ctx.translate(0, -602)
    drawPiece(images.inside)
    const glow = 1 - smooth(during(t, [TIMES.open[0], TIMES.open[1] + 0.35]))
    if (glow > 0) {
      ctx.globalAlpha = glow
      drawPiece(golden)
      ctx.globalAlpha = 1
    }
    ctx.restore()

    const awake = smooth(during(t, TIMES.eyes))
    const blink = during(t, TIMES.blink)
    const open = awake * (blink > 0 && blink < 1 ? Math.abs(1 - 2 * blink) : 1)
    if (open > 0.04) {
      ctx.save()
      ctx.translate(0, 512)
      ctx.scale(1, open)
      ctx.translate(0, -512)
      drawPiece(images.eyes)
      ctx.restore()
    }
    if (open < 0.3 && awake > 0.3) {
      ctx.strokeStyle = '#6b3a28'
      ctx.lineWidth = 5
      ctx.lineCap = 'round'
      for (const x of [426, 599]) {
        ctx.beginPath()
        ctx.moveTo(x - 32, 510)
        ctx.quadraticCurveTo(x, 526, x + 32, 510)
        ctx.stroke()
      }
    }
    drawPiece(images.shellBottom)
    ctx.save()
    applyClosed(lift)
    drawPiece(images.shellTop)
    ctx.restore()
  }

  function drawChips(t: number) {
    // Trocitos de cáscara que saltan al abrirse.
    const age = t - TIMES.open[0]
    if (age < 0 || age > 1) return
    const rnd = createRandom(7)
    for (let i = 0; i < 11; i++) {
      const side = 420 + rnd() * 330
      const vx = (side - 520) * 1.7 + (rnd() - 0.5) * 260
      const vy = -260 - rnd() * 760
      const x = side + vx * age
      const y = 470 + rnd() * 110 + vy * age + 1500 * age * age
      const r = 9 + rnd() * 15
      ctx.save()
      ctx.globalAlpha = clamp(age * 14) * clamp(1.6 - age * 1.7)
      ctx.translate(x, y)
      ctx.rotate(rnd() * TAU + age * (rnd() - 0.5) * 16)
      ctx.beginPath()
      ctx.moveTo(-r, r * 0.5)
      ctx.lineTo(-r * 0.2, -r * 0.8)
      ctx.lineTo(r, 0)
      ctx.lineTo(r * 0.1, r * 0.7)
      ctx.closePath()
      ctx.fillStyle = i % 4 === 0 ? '#e2cba8' : '#fcf4d9'
      ctx.strokeStyle = '#3b2016'
      ctx.lineWidth = 4
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }
  }

  function drawEgg(t: number): MovingEgg {
    const egg = eggAt(t)
    const angle = egg.angle + shake(t)
    const scale = egg.size / EGG.width
    const whole = t < TIMES.crack[0] - 0.1
    const down = (whole ? rimPoint(egg.turn, 0, 1).far : support(angle)) * scale
    // Sombra: tan ancha como el huevo en cada momento.
    const right = rimPoint(egg.turn, 1, 0).far * scale
    const left = rimPoint(egg.turn, -1, 0).far * scale
    ctx.fillStyle = 'rgba(8,24,28,.42)'
    ctx.beginPath()
    ctx.ellipse(
      egg.x + (right - left) / 2 - egg.size * 0.05,
      egg.y - egg.size * 0.035,
      (right + left) * 0.44,
      egg.size * 0.095,
      0,
      0,
      TAU,
    )
    ctx.fill()

    if (whole) {
      ctx.save()
      ctx.translate(egg.x, egg.y - down)
      ctx.scale(scale, scale)
      drawRollingEgg(egg.turn)
      ctx.restore()
      return egg
    }

    ctx.save()
    ctx.translate(egg.x, egg.y - down)
    ctx.rotate(angle)
    ctx.scale(scale, scale)
    ctx.translate(-EGG.cx, -EGG.cy)
    if (t < TIMES.open[0]) drawWholeEgg(t, angle)
    else drawOpenEgg(t)
    drawChips(t)
    ctx.restore()

    // Destello al romperse.
    const flash =
      Math.sin(during(t, [TIMES.light[0], TIMES.open[1] + 0.3]) * Math.PI) ** 2
    if (flash > 0) {
      const cy = egg.y - egg.size * 0.66
      const r = egg.size * 1.15
      const g = ctx.createRadialGradient(egg.x, cy, 0, egg.x, cy, r)
      g.addColorStop(0, `rgba(255,206,120,${0.62 * flash})`)
      g.addColorStop(0.45, `rgba(255,184,90,${0.2 * flash})`)
      g.addColorStop(1, 'rgba(255,180,80,0)')
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      ctx.fillStyle = g
      ctx.fillRect(egg.x - r, cy - r, r * 2, r * 2)
      ctx.restore()
    }
    return egg
  }

  function drawEggGrass(t: number, egg: MovingEgg) {
    // La hierba de delante, que además tapa la muesca que deja la del icono.
    const p = smooth(during(t, TIMES.stand))
    if (p <= 0) return
    for (const [dx, size] of [
      [-0.3, 0.09],
      [-0.2, 0.07],
      [-0.02, 0.06],
      [0.1, 0.08],
      [0.2, 0.12],
      [0.28, 0.1],
    ]) {
      const rise = Math.abs(dx) * 0.06
      stampTuft(
        sheets.grass.egg,
        W / 2 + dx * egg.size,
        scene.ground + egg.size * (0.02 - rise),
        egg.size * size * p,
        windAt(t, dx * 200),
        dx * 50,
      )
    }
  }

  function drawWind(t: number) {
    for (const [k, delay, y] of [
      [0, 0, 0.5],
      [1, 0.45, 0.57],
      [2, 1.05, 0.46],
    ]) {
      const p = during(t, [TIMES.gust[0] + delay, TIMES.gust[0] + delay + 1.25])
      if (p <= 0 || p >= 1) continue
      const head = lerp(-0.2, 1.7, p)
      ctx.save()
      const wave = (v: number) =>
        H * y + Math.sin(v * 5.2 + k * 1.7) * H * 0.034 + v * H * 0.05
      const long = 0.75
      const shade = ctx.createLinearGradient((head - long) * W, 0, head * W, 0)
      const strong = 0.3 * Math.sin(p * Math.PI)
      shade.addColorStop(0, 'rgba(223,241,255,0)')
      shade.addColorStop(0.6, `rgba(223,241,255,${strong})`)
      shade.addColorStop(1, 'rgba(223,241,255,0)')
      ctx.fillStyle = shade
      for (const [off, thick] of [
        [0, 17],
        [20, 6],
      ]) {
        ctx.beginPath()
        for (let i = 0; i <= 40; i++) {
          const v = head - (i / 40) * long
          ctx.lineTo(
            v * W,
            wave(v) + (off - (thick / 2) * Math.sin((i / 40) * Math.PI)) * unit,
          )
        }
        for (let i = 40; i >= 0; i--) {
          const v = head - (i / 40) * long
          ctx.lineTo(
            v * W,
            wave(v) + (off + (thick / 2) * Math.sin((i / 40) * Math.PI)) * unit,
          )
        }
        ctx.fill()
      }
      ctx.restore()
    }
  }

  function drawLeaf(color: string) {
    ctx.beginPath()
    ctx.moveTo(-1, 0)
    ctx.quadraticCurveTo(-0.1, -1.05, 1, 0)
    ctx.quadraticCurveTo(-0.1, 1.05, -1, 0)
    ctx.fillStyle = color
    ctx.fill()
    ctx.strokeStyle = '#2d5a41'
    ctx.lineWidth = 0.12
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-1.25, 0)
    ctx.lineTo(0.7, 0)
    ctx.stroke()
  }

  function stampLeaf(
    leaf: Leaf,
    x: number,
    y: number,
    spin: number,
    flip: number,
  ) {
    const k = leaf.size / LEAF
    ctx.save()
    ctx.translate(x * W, y * H)
    ctx.rotate(spin)
    ctx.scale(k, k * (0.35 + 0.65 * Math.abs(Math.sin(flip))))
    sheets.leaves[leaf.light ? 1 : 0]()
    ctx.restore()
  }

  function drawLeaves(t: number) {
    for (const leaf of scene.leaves) {
      const age = t - TIMES.gust[0] + 0.1 - leaf.delay
      const x = -0.1 + age * leaf.speed
      if (age < 0 || x > 1.15) continue
      const y = leaf.y + 0.05 * Math.sin(age * 2.4 + leaf.phase) + age * 0.035
      stampLeaf(leaf, x, y, age * 2.1 + leaf.phase, age * 3.2 + leaf.phase)
    }
    const FALL = 7.5
    for (const leaf of scene.fallingLeaves) {
      const age = t - leaf.delay
      if (age < 0) continue
      const p = (age % FALL) / FALL
      // Se mecen al caer, como un columpio.
      const swing = Math.sin(age * 1.7 + leaf.phase)
      const x = leaf.x + p * FALL * leaf.drift + 0.045 * swing
      const y = -0.05 + p * 0.95 - 0.012 * Math.abs(swing)
      stampLeaf(
        leaf,
        x,
        y,
        leaf.phase + age * 0.5 + 0.7 * swing,
        age * 1.5 + leaf.phase,
      )
    }
  }

  function drawLandingLeaves(t: number) {
    for (const leaf of scene.landingLeaves) {
      const p = during(t, [leaf.delay, leaf.delay + leaf.long])
      if (p <= 0) continue
      // Se mece cada vez menos, hasta quedarse tumbada.
      const calm = 1 - p ** 3
      const swing = Math.sin(p * leaf.long * 2.3 + leaf.phase) * calm
      const rest = (leaf.phase % 1.2) - 0.6
      const x = lerp(leaf.from, leaf.to, smooth(p)) + 0.07 * swing
      const y = lerp(-0.05, leaf.y, p ** 0.92) - 0.016 * Math.abs(swing)
      if (p === 1) {
        ctx.fillStyle = 'rgba(8,24,28,.3)'
        ctx.beginPath()
        ctx.ellipse(
          x * W + leaf.size * 0.12,
          y * H + leaf.size * 0.3,
          leaf.size * 0.95,
          leaf.size * 0.24,
          0,
          0,
          TAU,
        )
        ctx.fill()
      }
      stampLeaf(
        leaf,
        x,
        y,
        rest + 1.1 * swing + (1 - p) * 2,
        lerp(0.35, 1.4, 0.5 + 0.5 * swing) * calm + 0.35 * (1 - calm),
      )
    }
  }

  function drawFireflies(t: number) {
    const { firefly } = sheets
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    for (const f of scene.fireflies) {
      const x = f.x + Math.sin(t * f.speed + f.phase) * 14 * unit
      const y = f.y + Math.cos(t * f.speed * 1.3 + f.phase) * 10 * unit
      const a = 0.35 + 0.45 * Math.sin(t * 2.1 + f.phase)
      if (a <= 0) continue
      ctx.save()
      ctx.globalAlpha = a
      ctx.translate(x, y)
      ctx.scale(f.r / 2, f.r / 2)
      firefly()
      ctx.restore()
    }
    ctx.restore()
  }

  function drawCorners(t: number) {
    // Las hojas oscuras de las esquinas, como en el icono.
    const sway = windAt(t, 0) * 0.5
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.translate(side < 0 ? 0 : W, H + 6)
      for (const { dx, tuft } of sheets.corners) {
        ctx.save()
        ctx.transform(1, 0, -sway, 1, -side * dx * W, 0)
        tuft()
        ctx.restore()
      }
      ctx.restore()
    }
  }

  /** Pinta la escena en ese segundo. No guarda nada de una imagen a otra. */
  function draw(t: number) {
    if (W === 0) return
    const cam = smooth(during(t, TIMES.cameraDown))
    const up = cam * 0.66 * H
    const groundDrop = (1 - cam) * H * 0.78

    ctx.clearRect(0, 0, W, H)
    drawSky(up)
    drawStars(t, up, smooth(during(t, [0, 0.5])))
    ctx.globalAlpha = smooth(during(t, [0.05, 0.5]))
    // A la derecha, como en el icono: de ahí le viene la luz al huevo.
    sheets.moon(W * 0.79, H * 0.36 - up * 0.36)
    ctx.globalAlpha = 1

    const cloudUp = up * 0.42
    // Van hacia la izquierda muy despacio, y se paran antes de irse del todo.
    const drift = 60 * (1 - Math.exp(-t / 24))
    sheets.clouds[0](W * 0.1 - drift, H * 0.44 - cloudUp)
    sheets.clouds[1](W * 0.98 - drift * 1.4, H * 0.6 - cloudUp)
    sheets.clouds[2](W * 0.1 - drift * 1.1, H * 0.74 - cloudUp)
    sheets.clouds[3](W * 0.86 - drift, H * 0.83 - cloudUp)

    ctx.save()
    ctx.translate(0, groundDrop * 1.02)
    sheets.bushes()
    drawTufts('crest', t)
    sheets.hill()
    drawTufts('slope', t)
    ctx.save()
    ctx.translate(0, -groundDrop * 1.02)
    drawLeaves(t)
    ctx.restore()
    // Hasta que sube la colina pequeña, el huevo va por detrás de ella.
    const behind = during(t, TIMES.roll) < PATH[TOP][0]
    let egg = behind ? drawEgg(t) : null
    ctx.save()
    ctx.transform(
      1,
      0,
      -windAt(t, W) * 0.4,
      1,
      W * 0.97,
      scene.meadow(W * 0.97) + 8 * unit,
    )
    sheets.plant()
    ctx.restore()
    drawTufts('meadowEdge', t)
    sheets.meadow()
    drawTufts('meadow', t)
    drawFireflies(t)
    egg ??= drawEgg(t)
    drawEggGrass(t, egg)
    drawLandingLeaves(t)
    ctx.restore()
    ctx.save()
    ctx.translate(0, groundDrop * 1.5)
    drawCorners(t)
    ctx.restore()
    drawWind(t)
  }

  resize()
  return { draw, resize }
}
