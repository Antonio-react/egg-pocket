import type { ReactNode } from 'react'
import { useThemeColor } from '../../hooks/useThemeColor.ts'
import oak from '../../assets/oak/oak.webp'

const LAB_BACKGROUND_CLASS =
  'bg-[linear-gradient(#d3e6e1,#c3dad6_66%,#b7d0cd_66%_70.25%,#97b5b1_70.25%_74.5%,#7a9894_74.5%_78.75%,#69898a_78.75%_83%,#577577_83%_87.25%,#486666_87.25%_91.5%,#3e5a58_91.5%_95.75%,#395255_95.75%)]'

/** Escenario de 375 × 489 que se escala entero para caber en la pantalla. */
const STAGE_CLASS = 'absolute left-1/2 aspect-[375/489] -translate-x-1/2'

const STAGE_WIDTH_CLASS = 'w-[min(100cqw,76.7cqh)]'

/**
 * Con el teclado abierto queda poco alto y, en el iPhone instalado, la cara de Oak
 * caía detrás de la cámara y de la hora. Baja y encoge lo justo para que su cabeza
 * empiece por debajo; donde ya cabe, o sin esa franja, no cambia nada.
 */
const BELOW_CLOCK_CLASS =
  '[--clock:calc(env(safe-area-inset-top)*1.3)] [--stage:min(100cqh,130.4cqw,(100cqh-var(--clock))*1.15)] h-(--stage) bottom-[min(50cqh-0.445*var(--stage),100cqh-var(--clock)-0.85*var(--stage))]'

/**
 * Alto de Oak al fondo: lo que queda libre encima de los huevos. Ellos ocupan un
 * 30 % del escenario más unos 68 px del nombre, la flecha y el hueco con el círculo.
 * En el iPhone instalado también se resta la franja de la hora, que va por encima.
 */
const BACK_HEIGHT_CLASS =
  '[--oak-back:calc(64cqh-62px-env(safe-area-inset-top)*0.96)]'

/**
 * Centra a Oak con su plataforma: el mismo espacio encima de su cabeza que debajo de
 * la plataforma. El min() es el alto del escenario.
 */
const CENTERED_CLASS = 'bottom-[calc(50cqh-0.445*min(100cqh,130.4cqw))]'

/** Dónde se coloca Oak: solo en el centro, a la derecha con una criatura, o al fondo tras los huevos. */
export type OakPosition = 'center' | 'right' | 'back'

const OAK_CLASS: Readonly<Record<OakPosition, string>> = {
  center: 'bottom-[7%] left-1/2 h-[78%]',
  right: 'bottom-[7%] left-[65%] h-[78%]',
  back: 'bottom-[calc(30cqh+68px+var(--oak-back)*0.042)] left-1/2 h-(--oak-back)',
}

const PLATFORM_CLASS: Readonly<Record<OakPosition, string>> = {
  center: 'bottom-[4%] aspect-[270/64] w-[72%]',
  right: 'bottom-[4%] aspect-[352/76] w-[94%]',
  back: 'bottom-[calc(30cqh+68px)] aspect-[196/42] h-[calc(var(--oak-back)*0.178)]',
}

/** Con los huevos no se centra: Oak ya crece hasta llenar el hueco. */
const STAGE_PLACE_CLASS: Readonly<Record<OakPosition, string>> = {
  center: BELOW_CLOCK_CLASS,
  right: `${STAGE_WIDTH_CLASS} ${CENTERED_CLASS}`,
  back: `${STAGE_WIDTH_CLASS} bottom-0`,
}

export interface OakSceneProps {
  children?: ReactNode
  oakPosition?: OakPosition
}

/** El color de arriba de `LAB_BACKGROUND_CLASS`. */
export const LAB_TOP_COLOR = '#d3e6e1'

/** En el iPhone la hora sale en blanco y con el verde claro no se leería. */
export const LAB_IPHONE_COLOR = '#486666'

/** Escenario del laboratorio con el profesor Oak; encima se coloca lo que pida cada pantalla. */
export function OakScene({ children, oakPosition = 'center' }: OakSceneProps) {
  useThemeColor(LAB_TOP_COLOR, LAB_IPHONE_COLOR)

  return (
    <div
      className={`relative min-h-0 flex-1 overflow-hidden @container-size ${LAB_BACKGROUND_CLASS}`}
    >
      <div
        className={`${STAGE_CLASS} ${STAGE_PLACE_CLASS[oakPosition]} ${BACK_HEIGHT_CLASS}`}
      >
        <div
          aria-hidden="true"
          className={`absolute left-1/2 -translate-x-1/2 rounded-[50%] border-[5px] border-[#8fb3ab] bg-[#b5d0cb] ${PLATFORM_CLASS[oakPosition]}`}
        />
        <img
          src={oak}
          alt="Profesor Oak"
          className={`absolute max-w-none -translate-x-1/2 ${OAK_CLASS[oakPosition]}`}
        />
        {children}
      </div>
    </div>
  )
}
