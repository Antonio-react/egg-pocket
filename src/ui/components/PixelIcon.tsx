import type { PixelIconName } from './metadata.ts'

export interface PixelIconProps {
  name: PixelIconName
  className?: string
}

function AppleIcon() {
  return (
    <>
      <rect x="7" y="1" width="2" height="2" fill="#7c4a21" />
      <rect x="9" y="1" width="3" height="2" fill="#4aa83b" />
      <rect x="10" y="2" width="2" height="1" fill="#2f7d28" />
      <rect x="4" y="3" width="8" height="1" fill="#1e2438" />
      <rect x="3" y="4" width="10" height="1" fill="#1e2438" />
      <rect x="2" y="5" width="12" height="6" fill="#1e2438" />
      <rect x="3" y="11" width="10" height="2" fill="#1e2438" />
      <rect x="4" y="13" width="8" height="1" fill="#1e2438" />
      <rect x="5" y="14" width="6" height="1" fill="#1e2438" />
      <rect x="4" y="4" width="8" height="1" fill="#dc3545" />
      <rect x="3" y="5" width="10" height="6" fill="#dc3545" />
      <rect x="4" y="11" width="8" height="2" fill="#c12233" />
      <rect x="5" y="13" width="6" height="1" fill="#c12233" />
      <rect x="5" y="5" width="2" height="2" fill="#ff9ca4" />
      <rect x="4" y="7" width="1" height="2" fill="#ff9ca4" />
    </>
  )
}

function DropletIcon() {
  return (
    <>
      <rect x="7" y="1" width="2" height="2" fill="#1e2438" />
      <rect x="6" y="3" width="4" height="2" fill="#1e2438" />
      <rect x="5" y="5" width="6" height="2" fill="#1e2438" />
      <rect x="4" y="7" width="8" height="2" fill="#1e2438" />
      <rect x="3" y="9" width="10" height="4" fill="#1e2438" />
      <rect x="4" y="13" width="8" height="1" fill="#1e2438" />
      <rect x="5" y="14" width="6" height="1" fill="#1e2438" />
      <rect x="7" y="3" width="2" height="2" fill="#38bdf8" />
      <rect x="6" y="5" width="4" height="2" fill="#38bdf8" />
      <rect x="5" y="7" width="6" height="2" fill="#2596e8" />
      <rect x="4" y="9" width="8" height="3" fill="#2596e8" />
      <rect x="5" y="12" width="6" height="2" fill="#1d74c7" />
      <rect x="5" y="9" width="2" height="2" fill="#bae6fd" />
      <rect x="6" y="7" width="1" height="2" fill="#bae6fd" />
    </>
  )
}

function HeartIcon() {
  return (
    <>
      <rect x="3" y="2" width="4" height="1" fill="#1e2438" />
      <rect x="9" y="2" width="4" height="1" fill="#1e2438" />
      <rect x="2" y="3" width="6" height="2" fill="#1e2438" />
      <rect x="8" y="3" width="6" height="2" fill="#1e2438" />
      <rect x="1" y="5" width="14" height="4" fill="#1e2438" />
      <rect x="2" y="9" width="12" height="2" fill="#1e2438" />
      <rect x="4" y="11" width="8" height="2" fill="#1e2438" />
      <rect x="6" y="13" width="4" height="1" fill="#1e2438" />
      <rect x="7" y="14" width="2" height="1" fill="#1e2438" />
      <rect x="3" y="3" width="4" height="2" fill="#f43f75" />
      <rect x="9" y="3" width="4" height="2" fill="#f43f75" />
      <rect x="2" y="5" width="12" height="4" fill="#f43f75" />
      <rect x="3" y="9" width="10" height="2" fill="#e11d58" />
      <rect x="5" y="11" width="6" height="2" fill="#e11d58" />
      <rect x="7" y="13" width="2" height="1" fill="#e11d58" />
      <rect x="3" y="4" width="2" height="2" fill="#fda4c0" />
      <rect x="5" y="5" width="1" height="1" fill="#fda4c0" />
    </>
  )
}

function FlameIcon() {
  return (
    <>
      <rect x="7" y="1" width="2" height="2" fill="#1e2438" />
      <rect x="6" y="3" width="4" height="2" fill="#1e2438" />
      <rect x="4" y="5" width="8" height="3" fill="#1e2438" />
      <rect x="3" y="8" width="10" height="4" fill="#1e2438" />
      <rect x="4" y="12" width="8" height="2" fill="#1e2438" />
      <rect x="5" y="14" width="6" height="1" fill="#1e2438" />
      <rect x="7" y="3" width="2" height="2" fill="#f97316" />
      <rect x="5" y="5" width="6" height="3" fill="#f97316" />
      <rect x="4" y="8" width="8" height="4" fill="#ea580c" />
      <rect x="5" y="12" width="6" height="2" fill="#ea580c" />
      <rect x="6" y="7" width="4" height="3" fill="#facc15" />
      <rect x="5" y="10" width="6" height="3" fill="#fde047" />
      <rect x="7" y="11" width="2" height="2" fill="#fef9c3" />
    </>
  )
}

/** Icono pixel art en SVG nítido para barras de necesidades y botones de acción. */
export function PixelIcon({
  name,
  className = 'h-5 w-5 shrink-0',
}: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      {name === 'apple' && <AppleIcon />}
      {name === 'droplet' && <DropletIcon />}
      {name === 'heart' && <HeartIcon />}
      {name === 'flame' && <FlameIcon />}
    </svg>
  )
}
