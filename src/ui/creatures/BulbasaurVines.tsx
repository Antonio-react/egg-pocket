import { useEffect, useRef } from 'react'
import type { TimeOfDay } from '../../game/types.ts'
import type { VinePaths } from './metadata.ts'

/**
 * Momento del látigo: crece hasta la baya en el suelo (`grow`), la sube a la boca
 * (`lift`), la sujeta ondulando (`hold`) y se repliega hacia el bulbo (`retract`).
 */
export type VineStage = 'grow' | 'lift' | 'hold' | 'retract'

/** Lo que tarda en crecer (también en replegarse, con `animate-vine-retract`). */
export const VINE_GROW_MS = 350
/** Lo que tarda en subir la baya del suelo a la boca. */
export const VINE_LIFT_MS = 350
/** Una ida y vuelta de la ondulación mientras la sujeta. */
const VINE_SWAY_S = 1.4

/**
 * Contorno y cuerpo, con las medidas del dibujo oficial: el látigo mide el 7 % del
 * ancho del bulbo (12 px de 170) y el contorno, 2 px por lado. Aquí el bulbo mide
 * 55, así que queda en 3,9 (contorno) y 2,6 (cuerpo). El relleno está sacado del
 * mismo dibujo. El contorno es el verde oscuro del contorno del bulbo de nuestro
 * Bulbasaur (no casi negro, como en el oficial), para que parezca del mismo dibujo.
 */
const VINE_OUTLINE = '#1f4424'
const VINE_FILL = '#596233'
const DEFAULT_OUTLINE_WIDTH = 3.9
const DEFAULT_FILL_WIDTH = 2.6

const STAGE_CLASS: Readonly<Record<VineStage, string>> = {
  grow: 'animate-vine-grow',
  lift: '',
  hold: '',
  retract: 'animate-vine-retract',
}

export interface BulbasaurVineProps {
  vine: VinePaths
  stage: VineStage
  /**
   * `near`: el del lado que vemos; `far`: el del otro lado. Los dos van por delante
   * del dibujo y de la baya, para poder sujetarla.
   */
  side: 'near' | 'far'
  timeOfDay?: TimeOfDay
  /**
   * Dibujo de la postura actual. Si se pasa, el látigo se oculta donde ese dibujo
   * tapa la parte de arriba (la cabeza), así nace por detrás de ella y asoma justo
   * por su borde, sin corte.
   */
  hideBehindSrc?: string
  outlineWidth?: number
  fillWidth?: number
  hideBehindMaxY?: number
}

/** Hasta qué altura oculta la cabeza al látigo: por debajo, va siempre delante. */
const DEFAULT_HIDE_BEHIND_MAX_Y = 58

/**
 * Un látigo cepa de Bulbasaur, de una sola línea desde su punto de nacimiento.
 * Va dentro del mismo bloque que el dibujo, así que se mueve con él cuando rebota.
 *
 * No se anima desde React fotograma a fotograma (en el móvil va a saltos): crecer y
 * replegarse es CSS (`stroke-dashoffset`), y subir la baya y ondular son animaciones
 * SVG (`<animate>` sobre `d`), que el navegador mueve solo, también en Safari.
 *
 * El SVG es un 30 % más grande que el dibujo por cada lado, porque el doblez del
 * látigo de detrás se sale de él: de noche el SVG lleva un filtro, y Safari corta lo
 * que queda fuera de su recuadro. El `viewBox` crece igual, así que no se mueve nada.
 */
export function BulbasaurVine({
  vine,
  stage,
  side,
  timeOfDay = 'day',
  hideBehindSrc,
  outlineWidth = DEFAULT_OUTLINE_WIDTH,
  fillWidth = DEFAULT_FILL_WIDTH,
  hideBehindMaxY = DEFAULT_HIDE_BEHIND_MAX_Y,
}: BulbasaurVineProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const strokes = [
    { color: VINE_OUTLINE, width: outlineWidth },
    { color: VINE_FILL, width: fillWidth },
  ] as const

  // Al pasar a `lift`, arranca la subida y, cuando acaba, la ondulación.
  useEffect(() => {
    if (stage !== 'lift') return
    const svg = svgRef.current
    if (!svg) return
    for (const lift of svg.querySelectorAll<SVGAnimateElement>(
      'animate[data-anim="lift"]',
    )) {
      lift.beginElement()
    }
    for (const sway of svg.querySelectorAll<SVGAnimateElement>(
      'animate[data-anim="sway"]',
    )) {
      sway.beginElementAt(VINE_LIFT_MS / 1000)
    }
  }, [stage])

  const budId = `bulbasaur-vine-bud-${side}`
  const maskId = `bulbasaur-vine-mask-${side}`
  // `d` de base: en el suelo hasta que ha subido (así no hay un fotograma con el
  // látigo ya en la boca antes de que arranque la subida); después, en la boca.
  const baseD = stage === 'grow' || stage === 'lift' ? vine.ground : vine.hold
  const showBud = stage === 'lift' || stage === 'hold'
  const nightFilterClass =
    timeOfDay === 'night' ? 'brightness-[0.82] saturate-[0.92]' : ''

  return (
    <svg
      ref={svgRef}
      viewBox="-30 -30 160 160"
      aria-hidden="true"
      data-layer={`bulbasaur-vine-${side}`}
      className={`pointer-events-none absolute -inset-[30%] h-[160%] w-[160%] overflow-visible ${nightFilterClass}`.trim()}
    >
      <defs>
        {/*
          Capullo de la punta, como en el dibujo oficial: el látigo se va
          ensanchando, todo de la misma piel, hasta acabar redondo, con dos rayas
          cortas cerca de la punta, una a cada lado. Mide el
          29 % del ancho del bulbo (16) de largo y el 12 % (6,5) de ancho. La cola
          tiene el mismo ancho que el látigo y está abierta, para que salga de él sin
          una punta que parezca una hoja. Acaba justo en el final del látigo y sigue
          su dirección (`orient="auto"`). La caja (`viewBox`) tiene que dejar sitio al
          borde de la punta: lo que se sale, se corta en recto.
        */}
        <marker
          id={budId}
          viewBox="-17 -4 19 8"
          markerWidth="19"
          markerHeight="8"
          markerUnits="userSpaceOnUse"
          refX="-2.2"
          refY="0"
          orient="auto"
        >
          {/* Relleno: empieza con el ancho del cuerpo del látigo, así no se nota dónde se une. */}
          <path
            d="M -12.2 -1.3 L -12 -1.3 L -12 -1.62 C -9.5 -1.9, -7 -3.3, -3.5 -3.25 C -0.8 -3.2, 0.8 -1.7, 0.8 0 C 0.8 1.7, -0.8 3.2, -3.5 3.25 C -7 3.3, -9.5 1.9, -12 1.62 L -12 1.3 L -12.2 1.3 Z"
            fill={VINE_FILL}
          />
          {/*
            Contorno: arranca justo encima del contorno del látigo y lo continúa
            hasta la punta. El final del látigo (refX) queda dentro del capullo, para
            que su extremo redondeado no asome por delante.
          */}
          <path
            d="M -12 -1.62 C -9.5 -1.9, -7 -3.3, -3.5 -3.25 C -0.8 -3.2, 0.8 -1.7, 0.8 0 C 0.8 1.7, -0.8 3.2, -3.5 3.25 C -7 3.3, -9.5 1.9, -12 1.62"
            fill="none"
            stroke={VINE_OUTLINE}
            strokeWidth="0.65"
            strokeLinecap="butt"
            strokeLinejoin="round"
          />
          <path
            d="M -8 -1.2 C -5.5 -1.8, -2.8 -2.1, -0.8 -1.5 M -6 1.5 C -4.2 1.9, -2.4 1.9, -1 1.4"
            fill="none"
            stroke={VINE_OUTLINE}
            strokeWidth="0.5"
            strokeLinecap="round"
          />
        </marker>
        {hideBehindSrc ? (
          /*
            Máscara con la silueta del dibujo: blanco (se ve) en todo el recuadro
            menos donde está la cabeza, que se pinta en negro (no se ve). El filtro
            deja el dibujo en negro conservando su transparencia, así el borde de la
            cabeza corta el látigo con la misma forma que tiene.
          */
          <mask
            id={maskId}
            maskUnits="userSpaceOnUse"
            x="-30"
            y="-10"
            width="160"
            height="130"
          >
            <rect x="-30" y="-10" width="160" height="130" fill="white" />
            <filter id={`${maskId}-black`}>
              <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" />
            </filter>
            <clipPath id={`${maskId}-top`}>
              <rect x="-30" y="-10" width="160" height={hideBehindMaxY + 10} />
            </clipPath>
            <g clipPath={`url(#${maskId}-top)`}>
              <image
                href={hideBehindSrc}
                x="0"
                y="0"
                width="100"
                height="100"
                filter={`url(#${maskId}-black)`}
              />
            </g>
          </mask>
        ) : null}
      </defs>
      <g
        className={STAGE_CLASS[stage]}
        mask={hideBehindSrc ? `url(#${maskId})` : undefined}
      >
        {strokes.map((stroke, index) => (
          <path
            key={stroke.color}
            d={baseD}
            pathLength={1}
            fill="none"
            stroke={stroke.color}
            strokeWidth={stroke.width}
            strokeLinecap={vine.linecap}
            strokeDasharray={1}
            markerEnd={
              // En la última línea, para que el capullo quede encima del cuerpo.
              index === strokes.length - 1 && showBud
                ? `url(#${budId})`
                : undefined
            }
          >
            <animate
              data-anim="lift"
              attributeName="d"
              from={vine.ground}
              to={vine.hold}
              dur={`${VINE_LIFT_MS}ms`}
              begin="indefinite"
              fill="freeze"
              calcMode="spline"
              keyTimes="0;1"
              keySplines="0.42 0 0.58 1"
            />
            <animate
              data-anim="sway"
              attributeName="d"
              values={`${vine.hold};${vine.holdSway};${vine.hold}`}
              dur={`${VINE_SWAY_S}s`}
              begin="indefinite"
              repeatCount="indefinite"
              calcMode="spline"
              keyTimes="0;0.5;1"
              keySplines="0.42 0 0.58 1;0.42 0 0.58 1"
            />
          </path>
        ))}
      </g>
    </svg>
  )
}
