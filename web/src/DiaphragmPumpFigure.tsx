import { useMemo } from 'react'
import * as k from './iso/iso-kit'

// Bomba de diafragma neumática: dos cabezales de fluido a los lados y una
// cámara de aire central. Figura estática isométrica en tema claro.
const W = 380
const H = 270

const BASE = { x: -124, y: -62, w: 248, d: 124, r: 8 }
const AIR = { x: -40, y: -28, w: 80, d: 56, r: 6 }
const HEAD_L = [-82, 0] as const
const HEAD_R = [82, 0] as const
const HEAD_R_OUT = 26
const HEAD_TOP = 34
const INLET_FLANGE = { x: -120, y: -16, w: 6, d: 32, r: 2 }
const INLET_PIPE = { x: -114, y: -9, w: 20, d: 18, r: 4 }

const P = k.fitProjection(
  [...k.boxCorners(BASE, -10, 0), ...k.boxCorners(AIR, 0, 64), ...k.boxCorners({ x: 60, y: -26, w: 40, d: 52, r: 0 }, 0, 54)],
  W,
  H,
  { pad: 18, azimuth: 42 },
)

const at = (point: k.Point3) => k.iso(point, P)
const S = (paths: k.SolidPaths, style: k.SolidStyle = {}) => k.solidSvg(paths, style)
const L = (d: string, style: k.LineStyle = {}) => k.lineSvg(d, style)
const D = (points: Array<k.Flat | k.Point3>, style: { size?: number; tone?: k.Tone } = {}) => k.dotsSvg(points, style)

function head(cx: number, cy: number, withOutlet: boolean): string {
  const out: string[] = []
  // Cuerpo del cabezal, con brida superior y pernos.
  out.push(S(k.cylinder(cx, cy, HEAD_R_OUT, 0, HEAD_TOP, P, 64, 0.8), { tone: 'mid' }))
  out.push(L(k.ring(cx, cy, HEAD_R_OUT, HEAD_TOP, P, 64), { tone: 'hi' }))
  out.push(L(k.sideArc(cx, cy, HEAD_R_OUT, 16, P, 64), { tone: 'faint' }))
  out.push(S(k.cylinder(cx, cy, 20, HEAD_TOP, 6, P, 56, 0.6), { tone: 'hi' }))
  out.push(D(
    Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2
      return [cx + Math.cos(a) * 23, cy + Math.sin(a) * 23, HEAD_TOP + 6] as k.Point3
    }),
    { size: 0.45, tone: 'mid' },
  ))
  if (withOutlet) {
    // Válvula de descarga: cuerpo cilíndrico, brida y tubo de salida.
    out.push(S(k.cylinder(cx, cy, 9, HEAD_TOP + 6, 16, P, 40, 0.6), { tone: 'hi' }))
    out.push(S(k.cylinder(cx, cy, 13, HEAD_TOP + 6, 3, P, 40, 0.4), { tone: 'mid' }))
    out.push(L(k.ring(cx, cy, 13, HEAD_TOP + 9, P, 40), { tone: 'lo' }))
  }
  return out.join('')
}

function body(): string {
  const out: string[] = []
  out.push(`<path class="iso-halo" d="${k.haloOf(BASE, -10, 10, P)}"/>`)

  // Base con tornillos en las esquinas y placa de identificación.
  out.push(S(k.slabOf(BASE, -6, 6, P, 8, 1.6), { tone: 'lo' }))
  out.push(L(k.planOutline(k.insetPlan(BASE, 5), 0, P), { tone: 'faint' }))
  for (const [x, y] of k.corners(BASE, 10)) {
    out.push(L(k.ring(x, y, 2.2, 0, P, 16), { tone: 'lo' }))
    out.push(D([at([x, y, 0])], { size: 0.5 }))
  }
  const plate = { x: -20, y: BASE.y + BASE.d - 16, w: 40, d: 7, r: 1 }
  out.push(S(k.slabOf(plate, 0, 0.6, P, 3), { tone: 'mid', crease: 'none' }))
  out.push(L(k.lineOnTop([plate.x + 4, plate.y + 3.5], [plate.x + plate.w - 4, plate.y + 3.5], 0.7, P), { tone: 'lo' }))

  // Cabezales de fluido (izquierdo con entrada, derecho con salida).
  out.push(head(HEAD_L[0], HEAD_L[1], false))
  out.push(head(HEAD_R[0], HEAD_R[1], true))

  // Tubos de entrada y brida de succión.
  out.push(S(k.slabOf(INLET_PIPE, 8, 14, P, 6, 1), { tone: 'mid' }))
  out.push(S(k.slabOf(INLET_FLANGE, 4, 24, P, 6, 0.8), { tone: 'hi' }))
  out.push(D([[INLET_FLANGE.x - 0.1, -10, 12], [INLET_FLANGE.x - 0.1, 10, 12], [INLET_FLANGE.x - 0.1, -10, 26], [INLET_FLANGE.x - 0.1, 10, 26]], { size: 0.45 }))

  // Cámara de aire central.
  out.push(S(k.slabOf(AIR, 6, 46, P, 8, 1.6), { tone: 'mid' }))
  out.push(L(k.planOutline(k.insetPlan(AIR, 4), 52, P), { tone: 'faint' }))
  out.push(S(k.cylinder(0, 0, 14, 52, 8, P, 48, 0.8), { tone: 'hi', lit: true }))
  out.push(L(k.knurl(0, 0, 14, 52, 60, 36, P), { tone: 'lo' }))
  out.push(L(k.lineOnTop([-8, 0], [8, 0], 61, P), { tone: 'mid' }))

  // Válvulas de aire, tapas y tornillería de la cámara.
  out.push(S(k.cylinder(0, -34, 6, 0, 10, P, 24, 0.4), { tone: 'mid' }))
  out.push(D([at([-AIR.w / 2 + 6, AIR.y + 6, 52]), at([AIR.w / 2 - 6, AIR.y + 6, 52]), at([-AIR.w / 2 + 6, AIR.y + AIR.d - 6, 52]), at([AIR.w / 2 - 6, AIR.y + AIR.d - 6, 52])], { size: 0.5 }))

  // Anillos de diafragma sobre cada cabezal y válvulas de descarga con manguera.
  out.push(L(k.ring(HEAD_L[0], HEAD_L[1], 17, HEAD_TOP + 1, P, 48), { tone: 'lo' }))
  out.push(L(k.ring(HEAD_R[0], HEAD_R[1], 17, HEAD_TOP + 1, P, 48), { tone: 'lo' }))
  out.push(S(k.cylinder(HEAD_R[0], HEAD_R[1], 8, HEAD_TOP + 22, 4, P, 36, 0.4), { tone: 'hi' }))
  out.push(S(k.cylinder(HEAD_R[0], HEAD_R[1], 5, HEAD_TOP + 26, 8, P, 28, 0.3), { tone: 'mid' }))
  out.push(L(k.ring(HEAD_R[0], HEAD_R[1], 9, HEAD_TOP + 22, P, 36), { tone: 'lo' }))
  // Tuerca de descarga con su tope de barb.
  out.push(S(k.cylinder(HEAD_L[0], HEAD_L[1], 7, HEAD_TOP + 6, 14, P, 36, 0.5), { tone: 'mid' }))
  out.push(L(k.knurl(HEAD_L[0], HEAD_L[1], 7, HEAD_TOP + 6, HEAD_TOP + 10, 24, P), { tone: 'lo' }))
  // Línea de aire: manguera corta desde el puerto de la cámara.
  out.push(S(k.cylinder(0, -34, 3.2, 10, 10, P, 20, 0.3), { tone: 'faint' }))
  out.push(D([at([0, -34, 20])], { size: 0.4 }))
  // Patas bajo la base.
  for (const [x, y] of k.corners(BASE, 14)) {
    out.push(S(k.cylinder(x, y, 5, -10, 4, P, 24), { tone: 'lo' }))
  }
  // Pernos de la cámara de aire y su cubierta frontal.
  out.push(L(k.lineOnTop([AIR.x + 6, AIR.y + AIR.d - 4], [AIR.x + AIR.w - 6, AIR.y + AIR.d - 4], 46, P), { tone: 'faint' }))
  return out.join('')
}

export function DiaphragmPumpFigure() {
  const svg = useMemo(body, [])
  return (
    <figure className="iso" data-theme="light">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="iso-svg"
        role="img"
        aria-label="Bomba de diafragma neumática con dos cabezales de fluido, entrada con brida, salida con válvula y cámara de aire central."
      >
        <g dangerouslySetInnerHTML={{ __html: svg }} />
      </svg>
    </figure>
  )
}
