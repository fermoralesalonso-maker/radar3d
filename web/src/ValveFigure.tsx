import { useMemo } from 'react'
import * as k from './iso/iso-kit'

// Válvula de bola de paso total en medio corte. El plano de corte pasa por
// el eje de la tubería (y = 0) y se retira la mitad que mira al observador,
// así se ve la esfera con su paso, los asientos y el canal de flujo.
// Por convención de dibujo, el vástago y la palanca no se cortan.
// La palanca va paralela a la tubería: la válvula está abierta.
const W = 360
const H = 260

const BASE = { x: -116, y: -58, w: 232, d: 116, r: 8 }
const FLANGE = { half: 22, x0: 94, x1: 102, z0: 0, z1: 36 } // bridas en ±x
const PIPE = { half: 13, z0: 6, z1: 28 } // tramo de tubería
const BODY_R = 30
const BODY_H = 40
const CAP = { r: 22, z0: BODY_H, z1: BODY_H + 8 }
const GLAND = { r: 11, z0: CAP.z1, z1: CAP.z1 + 5 }
const BORE = { z0: 10, z1: 24 } // paso del fluido
const AXIS_Z = (BORE.z0 + BORE.z1) / 2
const BALL_R = 15
const CAVITY_R = 18
const STEM_R = 5
const STEM_Z0 = AXIS_Z + BALL_R - 5 // espiga dentro de la ranura de la esfera
const HANDLE_Z = GLAND.z1 + 13
const SUPPORT_X = 70 // soportes de la tubería en ±x

const P = k.fitProjection(
  [
    ...k.boxCorners(BASE, -10, 0),
    ...k.boxCorners({ x: -14, y: -10, w: 90, d: 20, r: 0 }, 0, HANDLE_Z + 10),
  ],
  W,
  H,
  { pad: 16, azimuth: 42 },
)

const at = (point: k.Point3) => k.iso(point, P)
const S = (paths: k.SolidPaths, style: k.SolidStyle = {}) => k.solidSvg(paths, style)
const L = (d: string, style: k.LineStyle = {}) => k.lineSvg(d, style)
const D = (points: Array<k.Flat | k.Point3>, style: { size?: number; tone?: k.Tone } = {}) => k.dotsSvg(points, style)

// Media circunferencia del lado y ≤ 0, como anillo de planta para extrude.
function halfDisc(r: number, steps = 36): k.Plane[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = Math.PI + (Math.PI * i) / steps
    return [Math.cos(a) * r, Math.sin(a) * r] as k.Plane
  })
}

// Medio bloque (lado y ≤ 0) para tubos, bridas y soportes.
const halfBox = (x0: number, x1: number, half: number, z0: number, z1: number) =>
  k.extrude(
    [
      [x0, -half],
      [x1, -half],
      [x1, 0],
      [x0, 0],
    ],
    z0,
    z1 - z0,
    P,
  )

// Figuras sobre el plano de corte y = 0, en coordenadas (x, z).
const onCut = (x: number, z: number) => at([x, 0, z])
const cutRect = (x0: number, x1: number, z0: number, z1: number) =>
  k.pathOf([onCut(x0, z0), onCut(x1, z0), onCut(x1, z1), onCut(x0, z1)], true)
const cutCircle = (cx: number, cz: number, r: number, steps = 56) =>
  k.pathOf(
    Array.from({ length: steps }, (_, i) => {
      const t = (i / steps) * Math.PI * 2
      return onCut(cx + Math.cos(t) * r, cz + Math.sin(t) * r)
    }),
    true,
  )
// Franja z0..z1 recortada por un círculo (el paso dentro de la esfera).
function bandInCircle(cx: number, cz: number, r: number, z0: number, z1: number, steps = 12) {
  const left: k.Flat[] = []
  const right: k.Flat[] = []
  for (let i = 0; i <= steps; i++) {
    const z = z0 + ((z1 - z0) * i) / steps
    const w = Math.sqrt(Math.max(0, r * r - (z - cz) ** 2))
    left.push(onCut(cx - w, z))
    right.push(onCut(cx + w, z))
  }
  return k.pathOf([...left, ...right.reverse()], true)
}

const HATCH_SECTION = 'valve-hatch-body'
const HATCH_BALL = 'valve-hatch-ball'

function base(): string {
  const out: string[] = []
  out.push(`<path class="iso-halo" d="${k.haloOf(BASE, -10, 10, P)}"/>`)
  for (const [x, y] of k.corners(BASE, 14)) {
    out.push(S(k.cylinder(x, y, 5, -10, 4, P, 24), { tone: 'lo' }))
  }
  out.push(S(k.slabOf(BASE, -6, 6, P, 8, 1.6), { tone: 'lo' }))
  out.push(L(k.planOutline(k.insetPlan(BASE, 5), 0, P), { tone: 'faint' }))
  for (const [x, y] of k.corners(BASE, 10)) {
    out.push(L(k.ring(x, y, 2.2, 0, P, 16), { tone: 'lo' }))
    out.push(D([at([x, y, 0])], { size: 0.5 }))
  }
  // Placa de identificación con tres renglones.
  const plate = { x: -24, y: BASE.y + BASE.d - 18, w: 48, d: 10, r: 1 }
  out.push(S(k.slabOf(plate, 0, 0.6, P, 3), { tone: 'mid', crease: 'none' }))
  for (const dy of [2.6, 5, 7.4]) {
    out.push(L(k.lineOnTop([plate.x + 4, plate.y + dy], [plate.x + plate.w - (dy === 7.4 ? 18 : 4), plate.y + dy], 0.7, P), { tone: 'lo', free: 'end' }))
  }
  out.push(D([at([plate.x + 2, plate.y + 5, 0.6]), at([plate.x + plate.w - 2, plate.y + 5, 0.6])], { size: 0.4 }))
  return out.join('')
}

// Mitades sólidas (y ≤ 0), de atrás hacia adelante: -x está lejos, +x cerca.
function halves(): string {
  const out: string[] = []
  const side = (sign: -1 | 1) => {
    const parts: string[] = []
    const fx0 = sign < 0 ? -FLANGE.x1 : FLANGE.x0
    const fx1 = sign < 0 ? -FLANGE.x0 : FLANGE.x1
    const px0 = sign < 0 ? -FLANGE.x0 : 27
    const px1 = sign < 0 ? -27 : FLANGE.x0
    const sx = sign * SUPPORT_X
    const support = S(halfBox(sx - 6, sx + 6, 12, 0, PIPE.z0), { tone: 'lo' })
    const flange = S(halfBox(fx0, fx1, FLANGE.half, FLANGE.z0, FLANGE.z1), { tone: 'hi' })
    const pipe = S(halfBox(px0, px1, PIPE.half, PIPE.z0, PIPE.z1), { tone: 'mid' })
    // Lado lejano: brida, soporte, tubo. Lado cercano: soporte, tubo, brida.
    if (sign < 0) parts.push(flange, support, pipe)
    else parts.push(support, pipe, flange)
    return parts.join('')
  }
  out.push(side(-1))
  out.push(S(k.extrude(halfDisc(BODY_R, 48), 0, BODY_H, P, { bevel: 0.8 }), { tone: 'mid' }))
  out.push(S(k.extrude(halfDisc(CAP.r, 40), CAP.z0, CAP.z1 - CAP.z0, P, { bevel: 0.6 }), { tone: 'mid' }))
  out.push(S(k.extrude(halfDisc(GLAND.r, 28), GLAND.z0, GLAND.z1 - GLAND.z0, P, { bevel: 0.5 }), { tone: 'hi' }))
  // Pernos de la tapa (solo los de la mitad que queda).
  const pins = Array.from({ length: 4 }, (_, i) => {
    const a = Math.PI + ((i + 0.5) / 4) * Math.PI
    return [Math.cos(a) * 17, Math.sin(a) * 17, CAP.z1] as k.Point3
  })
  out.push(D(pins, { size: 0.5, tone: 'mid' }))
  out.push(side(1))
  // Pernos en la cara exterior de la brida cercana.
  out.push(D([[FLANGE.x1 + 0.1, -16, 7], [FLANGE.x1 + 0.1, -16, 29]], { size: 0.5 }))
  return out.join('')
}

// Cara de corte: material rayado, interiores en sombra, asientos y esfera.
function section(): string {
  const out: string[] = []
  const material = [
    cutRect(-FLANGE.x1, -FLANGE.x0, FLANGE.z0, FLANGE.z1),
    cutRect(-FLANGE.x0, -BODY_R, PIPE.z0, PIPE.z1),
    cutRect(-BODY_R, BODY_R, 0, BODY_H),
    cutRect(-CAP.r, CAP.r, CAP.z0, CAP.z1),
    cutRect(-GLAND.r, GLAND.r, GLAND.z0, GLAND.z1),
    cutRect(BODY_R, FLANGE.x0, PIPE.z0, PIPE.z1),
    cutRect(FLANGE.x0, FLANGE.x1, FLANGE.z0, FLANGE.z1),
    cutRect(-SUPPORT_X - 6, -SUPPORT_X + 6, 0, PIPE.z0),
    cutRect(SUPPORT_X - 6, SUPPORT_X + 6, 0, PIPE.z0),
  ].join('')
  out.push(`<path d="${material}" fill="var(--anatomy-face)" stroke="none"/>`)
  out.push(`<path d="${material}" fill="url(#${HATCH_SECTION})" stroke="none"/>`)
  out.push(L(material, { tone: 'hi' }))

  // Interiores: canal de flujo, cámara de la esfera y alojamiento del vástago.
  const inside = [
    cutRect(-FLANGE.x1, FLANGE.x1, BORE.z0, BORE.z1),
    cutCircle(0, AXIS_Z, CAVITY_R),
    cutRect(-STEM_R - 0.6, STEM_R + 0.6, AXIS_Z + CAVITY_R - 2, GLAND.z1),
  ].join('')
  out.push(`<path d="${inside}" fill="var(--anatomy-shade-0)" stroke="none"/>`)
  // Fondo del canal: la línea donde la pared curva se aleja del corte.
  out.push(L(k.pathOf([onCut(-FLANGE.x1, AXIS_Z), onCut(-CAVITY_R, AXIS_Z)]), { tone: 'faint' }))
  out.push(L(k.pathOf([onCut(CAVITY_R, AXIS_Z), onCut(FLANGE.x1, AXIS_Z)]), { tone: 'faint' }))
  out.push(L(cutRect(-FLANGE.x1, -CAVITY_R + 0.5, BORE.z0, BORE.z1), { tone: 'mid' }))
  out.push(L(cutRect(CAVITY_R - 0.5, FLANGE.x1, BORE.z0, BORE.z1), { tone: 'mid' }))
  out.push(L(cutCircle(0, AXIS_Z, CAVITY_R), { tone: 'mid' }))

  // Asientos de PTFE: anillos que abrazan la esfera junto a cada orilla del
  // paso, entre la esfera y la pared de la cámara (sectores de corona).
  const seatSector = (from: number, to: number, steps = 10) => {
    const outer: k.Flat[] = []
    const inner: k.Flat[] = []
    for (let i = 0; i <= steps; i++) {
      const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180
      outer.push(onCut(Math.cos(a) * CAVITY_R, AXIS_Z + Math.sin(a) * CAVITY_R))
      inner.push(onCut(Math.cos(a) * BALL_R, AXIS_Z + Math.sin(a) * BALL_R))
    }
    return k.pathOf([...outer, ...inner.reverse()], true)
  }
  const seats = [
    [28, 58],
    [122, 152],
    [208, 238],
    [302, 332],
  ]
    .map(([from, to]) => seatSector(from, to))
    .join('')
  out.push(`<path d="${seats}" fill="var(--anatomy-shade-2)" stroke="none"/>`)
  out.push(L(seats, { tone: 'mid' }))

  // Esfera cortada: rayado en sentido contrario y paso abierto.
  const ball = cutCircle(0, AXIS_Z, BALL_R)
  out.push(`<path d="${ball}" fill="var(--anatomy-face)" stroke="none"/>`)
  out.push(`<path d="${ball}" fill="url(#${HATCH_BALL})" stroke="none"/>`)
  const bore = bandInCircle(0, AXIS_Z, BALL_R, BORE.z0, BORE.z1)
  out.push(`<path d="${bore}" fill="var(--anatomy-shade-1)" stroke="none"/>`)
  out.push(L(bore, { tone: 'mid' }))
  // Ranura de la esfera para la espiga del vástago.
  out.push(`<path d="${cutRect(-3.5, 3.5, STEM_Z0, AXIS_Z + BALL_R)}" fill="var(--anatomy-shade-1)" stroke="none"/>`)
  out.push(L(ball, { tone: 'lit' }))
  return out.join('')
}

// Vástago y palanca, enteros por convención.
function operator(): string {
  const out: string[] = []
  out.push(S(k.cylinder(0, 0, 3.4, STEM_Z0, GLAND.z1 - STEM_Z0, P, 24, 0.3), { tone: 'hi', crease: 'none' }))
  out.push(S(k.cylinder(0, 0, STEM_R, GLAND.z1, HANDLE_Z - GLAND.z1, P, 32, 0.4), { tone: 'hi' }))
  out.push(L(k.sideArc(0, 0, STEM_R, GLAND.z1 + 4, P, 24), { tone: 'lo' }))
  // Arandela y palanca paralela a la tubería.
  out.push(S(k.cylinder(0, 0, 8, HANDLE_Z - 1.5, 1.5, P, 32, 0.3), { tone: 'mid' }))
  const lever = { x: -12, y: -7, w: 86, d: 14, r: 4 }
  out.push(S(k.slabOf(lever, HANDLE_Z, 4, P, 6, 0.8), { tone: 'hi', lit: true }))
  // Funda de la empuñadura con sus estrías.
  const grip = { x: 44, y: -8, w: 32, d: 16, r: 5 }
  out.push(S(k.slabOf(grip, HANDLE_Z - 0.5, 5.5, P, 6, 0.8), { tone: 'mid' }))
  for (let x = grip.x + 6; x <= grip.x + grip.w - 6; x += 4) {
    out.push(L(k.lineOnTop([x, grip.y + 2], [x, grip.y + grip.d - 2], HANDLE_Z + 5, P), { tone: 'lo' }))
  }
  // Tuerca de la palanca.
  out.push(S(k.cylinder(0, 0, 5.5, HANDLE_Z + 4, 3, P, 6, 0.3), { tone: 'mid' }))
  out.push(D([at([0, 0, HANDLE_Z + 7])], { size: 0.6, tone: 'hi' }))
  return out.join('')
}

const DEFS = `<defs>
  <pattern id="${HATCH_SECTION}" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <line x1="0" y1="0" x2="0" y2="3.2" stroke="var(--anatomy-lo)" stroke-width="0.45"/>
  </pattern>
  <pattern id="${HATCH_BALL}" width="2.2" height="2.2" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
    <line x1="0" y1="0" x2="0" y2="2.2" stroke="var(--anatomy-mid)" stroke-width="0.45"/>
  </pattern>
</defs>`

export function ValveFigure() {
  const svg = useMemo(() => DEFS + base() + halves() + section() + operator(), [])
  return (
    <figure className="iso" data-theme="light">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="iso-svg"
        role="img"
        aria-label="Válvula de bola en medio corte, abierta: se ven la esfera con su paso alineado a la tubería, los asientos, el canal de flujo, el vástago y la palanca paralela a la tubería."
      >
        <g dangerouslySetInnerHTML={{ __html: svg }} />
      </svg>
    </figure>
  )
}
