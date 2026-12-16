import type { ReactNode } from 'react'
import oak from '../../assets/oak/oak.webp'

const LAB_BACKGROUND_CLASS =
  'bg-[linear-gradient(#d3e6e1,#c3dad6_66%,#b7d0cd_66%_70.25%,#97b5b1_70.25%_74.5%,#7a9894_74.5%_78.75%,#69898a_78.75%_83%,#577577_83%_87.25%,#486666_87.25%_91.5%,#3e5a58_91.5%_95.75%,#395255_95.75%)]'

/** Escenario de 375 × 489 que se escala entero para caber en la pantalla. */
const STAGE_CLASS =
  'absolute bottom-0 left-1/2 aspect-[375/489] w-[min(100cqw,76.7cqh)] -translate-x-1/2'

/** Dónde se coloca Oak: solo en el centro, a la derecha con una criatura, o al fondo tras los huevos. */
export type OakPosition = 'center' | 'right' | 'back'

const OAK_CLASS: Readonly<Record<OakPosition, string>> = {
  center: 'bottom-[7%] left-1/2 h-[78%]',
  right: 'bottom-[7%] left-[65%] h-[78%]',
  back: 'bottom-[49%] left-1/2 h-[48%]',
}

const PLATFORM_CLASS: Readonly<Record<OakPosition, string>> = {
  center: 'bottom-[4%] aspect-[270/64] w-[72%]',
  right: 'bottom-[4%] aspect-[352/76] w-[94%]',
  back: 'bottom-[47%] aspect-[196/42] w-[52%]',
}

export interface OakSceneProps {
  children?: ReactNode
  oakPosition?: OakPosition
}

/** Escenario del laboratorio con el profesor Oak; encima se coloca lo que pida cada pantalla. */
export function OakScene({ children, oakPosition = 'center' }: OakSceneProps) {
  return (
    <div
      className={`relative min-h-0 flex-1 overflow-hidden [container-type:size] ${LAB_BACKGROUND_CLASS}`}
    >
      <div className={STAGE_CLASS}>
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
