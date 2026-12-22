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
 * 55, así que queda en 3,9 (contorno) y 2,6 (cuerpo). Los colores están sacados
 * del mismo dibujo.
 */
const VINE_OUTLINE = '#2d311a'
const VINE_FILL = '#596233'
const VINE_STROKES = [
  { color: VINE_OUTLINE, width: 3.9 },
  { color: VINE_FILL, width: 2.6 },
] as const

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
}

/**
 * Un látigo cepa de Bulbasaur, de una sola línea desde su punto de nacimiento.
 * Va dentro del mismo bloque que el dibujo, así que se mueve con él cuando rebota.
 *
 * No se anima desde React fotograma a fotograma (en el móvil va a saltos): crecer y
 * replegarse es CSS (`stroke-dashoffset`), y subir la baya y ondular son animaciones
 * SVG (`<animate>` sobre `d`), que el navegador mueve solo, también en Safari.
 */
export function BulbasaurVine({
  vine,
  stage,
  side,
  timeOfDay = 'day',
}: BulbasaurVineProps) {
  const svgRef = useRef<SVGSVGElement>(null)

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
  // `d` de base: en el suelo hasta que ha subido (así no hay un fotograma con el
  // látigo ya en la boca antes de que arranque la subida); después, en la boca.
  const baseD = stage === 'grow' || stage === 'lift' ? vine.ground : vine.hold
  const showBud = stage === 'lift' || stage === 'hold'
  const nightFilterClass =
    timeOfDay === 'night' ? 'brightness-[0.82] saturate-[0.92]' : ''

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 100 100"
      aria-hidden="true"
      data-layer={`bulbasaur-vine-${side}`}
      className={`pointer-events-none absolute inset-0 h-full w-full overflow-visible ${nightFilterClass}`.trim()}
    >
      <defs>
        {/*
          Capullo de la punta, como en el dibujo oficial: el látigo se va
          ensanchando, todo de la misma piel, hasta acabar redondo, con dos rayas
          cortas cerca de la punta, una a cada lado. Mide el
          29 % del ancho del bulbo (16) de largo y el 12 % (6,5) de ancho. La cola
          tiene el mismo ancho que el látigo y está abierta, para que salga de él sin
          una punta que parezca una hoja. Acaba justo en el final del látigo y sigue
          su dirección (`orient="auto"`).
        */}
        <marker
          id={budId}
          viewBox="-17 -4 18 8"
          markerWidth="18"
          markerHeight="8"
          markerUnits="userSpaceOnUse"
          refX="-2.2"
          refY="0"
          orient="auto"
        >
          {/* Relleno: empieza con el ancho del cuerpo del látigo, así no se nota dónde se une. */}
          <path
            d="M -15 -1.3 L -12 -1.3 L -12 -1.62 C -9.5 -1.9, -7 -3.3, -3.5 -3.25 C -0.8 -3.2, 0.8 -1.7, 0.8 0 C 0.8 1.7, -0.8 3.2, -3.5 3.25 C -7 3.3, -9.5 1.9, -12 1.62 L -12 1.3 L -15 1.3 Z"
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
      </defs>
      <g className={STAGE_CLASS[stage]}>
        {VINE_STROKES.map((stroke, index) => (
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
              index === VINE_STROKES.length - 1 && showBud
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
