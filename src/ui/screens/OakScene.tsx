import type { ReactNode } from 'react'
import oak from '../../assets/oak/oak.webp'

const LAB_BACKGROUND_CLASS =
  'bg-[linear-gradient(#d3e6e1,#c3dad6_66%,#b7d0cd_66%_70.25%,#97b5b1_70.25%_74.5%,#7a9894_74.5%_78.75%,#69898a_78.75%_83%,#577577_83%_87.25%,#486666_87.25%_91.5%,#3e5a58_91.5%_95.75%,#395255_95.75%)]'

/** Escenario de 375 × 489 que se escala entero para caber en la pantalla. */
const STAGE_CLASS =
  'absolute bottom-0 left-1/2 aspect-[375/489] w-[min(100cqw,76.7cqh)] -translate-x-1/2'

export interface OakSceneProps {
  children?: ReactNode
  oakPosition?: 'center' | 'right'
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
          className={`absolute bottom-[4%] left-1/2 -translate-x-1/2 rounded-[50%] border-[5px] border-[#8fb3ab] bg-[#b5d0cb] ${oakPosition === 'right' ? 'aspect-[352/76] w-[94%]' : 'aspect-[270/64] w-[72%]'}`}
        />
        <img
          src={oak}
          alt="Profesor Oak"
          className={`absolute bottom-[7%] h-[78%] max-w-none -translate-x-1/2 ${
            oakPosition === 'right' ? 'left-[65%]' : 'left-1/2'
          }`}
        />
        {children}
      </div>
    </div>
  )
}
