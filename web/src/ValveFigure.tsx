import { useMemo } from 'react'
import * as k from './iso/iso-kit'

// Válvula de bola de paso total: cuerpo central, vástago y palanca, con
// bridas en ambos extremos. Figura estática isométrica en tema claro.
const W = 360
const H = 260

const BASE = { x: -112, y: -58, w: 224, d: 116, r: 8 }
const BODY_R = 30
const BODY_H = 40
const LEFT_PIPE = { x: -98, y: -13, w: 64, d: 26, r: 4 }
const RIGHT_PIPE = { x: 34, y: -13, w: 64, d: 26, r: 4 }
const LEFT_FLANGE = { x: -102, y: -22, w: 8, d: 44, r: 3 }
const RIGHT_FLANGE = { x: 94, y: -22, w: 8, d: 44, r: 3 }
const HANDLE_Z = BODY_H + 26

const P = k.fitProjection(
  [...k.boxCorners(BASE, -10, 0), ...k.boxCorners({ x: -10, y: -40, w: 20, d: 80, r: 0 }, 0, HANDLE_Z + 10)],
  W,
  H,
  { pad: 18, azimuth: 42 },
)

const at = (point: k.Point3) => k.iso(point, P)
const S = (paths: k.SolidPaths, style: k.SolidStyle = {}) => k.solidSvg(paths, style)
const L = (d: string, style: k.LineStyle = {}) => k.lineSvg(d, style)
const D = (points: Array<k.Flat | k.Point3>, style: { size?: number; tone?: k.Tone } = {}) => k.dotsSvg(points, style)

function body(): string {
  const out: string[] = []
  out.push(`<path class="iso-halo" d="${k.haloOf(BASE, -10, 10, P)}"/>`)

  // Base y tornillos en las esquinas.
  out.push(S(k.slabOf(BASE, -6, 6, P, 8, 1.6), { tone: 'lo' }))
  out.push(L(k.planOutline(k.insetPlan(BASE, 5), 0, P), { tone: 'faint' }))
  for (const [x, y] of k.corners(BASE, 10)) {
    out.push(L(k.ring(x, y, 2.2, 0, P, 16), { tone: 'lo' }))
    out.push(D([at([x, y, 0])], { size: 0.5 }))
  }

  // Etiqueta de placa sobre la base.
  const plate = { x: -20, y: BASE.y + BASE.d - 16, w: 40, d: 7, r: 1 }
  out.push(S(k.slabOf(plate, 0, 0.6, P, 3), { tone: 'mid', crease: 'none' }))
  out.push(L(k.lineOnTop([plate.x + 4, plate.y + 3.5], [plate.x + plate.w - 4, plate.y + 3.5], 0.7, P), { tone: 'lo' }))

  // Nariz de la pieza de paso (tubo lateral) y bridas.
  out.push(S(k.slabOf(LEFT_PIPE, 6, 22, P, 8, 1.2), { tone: 'mid' }))
  out.push(S(k.slabOf(RIGHT_PIPE, 6, 22, P, 8, 1.2), { tone: 'mid' }))
  out.push(S(k.slabOf(LEFT_FLANGE, 2, 36, P, 6, 0.8), { tone: 'hi' }))
  out.push(S(k.slabOf(RIGHT_FLANGE, 2, 36, P, 6, 0.8), { tone: 'hi' }))
  const bolts = (x: number) => [
    [x, -16, 8],
    [x, 16, 8],
    [x, -16, 34],
    [x, 16, 34],
  ] as k.Point3[]
  out.push(D(bolts(LEFT_FLANGE.x - 0.1), { size: 0.5 }))
  out.push(D(bolts(RIGHT_FLANGE.x + RIGHT_FLANGE.w + 0.1), { size: 0.5 }))

  // Cuerpo central, con su tapa superior y pernos.
  out.push(S(k.cylinder(0, 0, BODY_R, 0, BODY_H, P, 72, 0.8), { tone: 'mid' }))
  out.push(L(k.ring(0, 0, BODY_R, BODY_H, P, 72), { tone: 'hi' }))
  out.push(L(k.sideArc(0, 0, BODY_R, 14, P, 72), { tone: 'faint' }))
  out.push(S(k.cylinder(0, 0, 22, BODY_H, 8, P, 64, 0.8), { tone: 'mid' }))
  const pins = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2
    return [Math.cos(a) * 17, Math.sin(a) * 17, BODY_H + 8] as k.Point3
  })
  out.push(D(pins, { size: 0.5, tone: 'mid' }))

  // Vástago y palanca.
  out.push(S(k.cylinder(0, 0, 7, BODY_H + 8, 14, P, 40, 0.5), { tone: 'hi' }))
  out.push(S(k.slabOf({ x: -9, y: -40, w: 18, d: 80, r: 4 }, HANDLE_Z, 6, P, 6, 0.8), { tone: 'hi', lit: true }))
  out.push(L(k.lineOnTop([-6, -30], [6, -30], HANDLE_Z + 6, P), { tone: 'lit' }))
  out.push(D([at([0, 0, HANDLE_Z + 6])], { size: 0.8, tone: 'hi' }))
  out.push(D([at([0, -34, HANDLE_Z + 6]), at([0, 34, HANDLE_Z + 6])], { size: 0.45, tone: 'mid' }))
  // Tuerca de empaque del vástago, con moleteado y anillo de sello.
  out.push(S(k.cylinder(0, 0, 11, BODY_H + 8, 5, P, 48, 0.6), { tone: 'mid' }))
  out.push(L(k.knurl(0, 0, 11, BODY_H + 8, BODY_H + 13, 30, P), { tone: 'lo' }))
  out.push(L(k.ring(0, 0, 9, BODY_H + 14, P, 40), { tone: 'lo' }))
  // Collarines de unión entre la pieza de paso y el cuerpo.
  out.push(S(k.slabOf({ x: -37, y: -17, w: 6, d: 34, r: 2 }, 6, 26, P, 6, 0.6), { tone: 'hi' }))
  out.push(S(k.slabOf({ x: 31, y: -17, w: 6, d: 34, r: 2 }, 6, 26, P, 6, 0.6), { tone: 'hi' }))
  // Líneas de costura a lo largo de los tubos, cortadas antes de cada brida.
  out.push(L(k.lineOnTop([LEFT_PIPE.x + 6, 0], [LEFT_PIPE.x + LEFT_PIPE.w - 6, 0], 28, P), { tone: 'faint' }))
  out.push(L(k.lineOnTop([RIGHT_PIPE.x + 6, 0], [RIGHT_PIPE.x + RIGHT_PIPE.w - 6, 0], 28, P), { tone: 'faint' }))
  // Pernos del tope de la palanca y tope de carrera de 90°.
  out.push(S(k.cylinder(-22, 0, 4, 0, 6, P, 24, 0.4), { tone: 'lo' }))
  out.push(S(k.slabOf({ x: -26, y: -2, w: 8, d: 4, r: 1 }, 0, 10, P, 3, 0.4), { tone: 'mid' }))
  out.push(D([at([-22, 0, 6])], { size: 0.4 }))
  // Pies de la base.
  for (const [x, y] of k.corners(BASE, 14)) {
    out.push(S(k.cylinder(x, y, 5, -10, 4, P, 24), { tone: 'lo' }))
  }
  return out.join('')
}

export function ValveFigure() {
  const svg = useMemo(body, [])
  return (
    <figure className="iso" data-theme="light">
      <svg viewBox={`0 0 ${W} ${H}`} className="iso-svg" role="img" aria-label="Válvula de bola de paso total con bridas en ambos extremos y palanca de maniobra.">
        <g dangerouslySetInnerHTML={{ __html: svg }} />
      </svg>
    </figure>
  )
}
