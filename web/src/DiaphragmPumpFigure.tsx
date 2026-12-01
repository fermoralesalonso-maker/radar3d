import { useEffect, useMemo, useRef } from 'react'
import * as k from './iso/iso-kit'

// Bomba de doble diafragma neumática (AODD) en medio corte.
// El plano de corte pasa por el eje del vástago (y = 0) y se retira la mitad
// que mira al observador. Un vástago une los dos diafragmas: cuando se mueve
// hacia +x, la cámara izquierda se agranda y aspira (su bola de entrada se
// levanta) mientras la derecha se achica y descarga (su bola de salida se
// levanta). Luego se invierte. Por convención, vástago y bolas no se cortan.
const W = 380
const H = 290

const BASE = { x: -84, y: -40, w: 168, d: 64, r: 8 }
const RIM = 26 // plano donde se sujeta el borde de cada diafragma (±x)
const WALL = 52 // pared interior de las tapas de fluido (±x)
const CH = { z0: 25, z1: 65 } // altura libre de la cámara
const CZ = (CH.z0 + CH.z1) / 2
const BLOCK = 18 // cara de la sección central hacia el aire (±x)
const HX = 41 // eje de las cajas de las válvulas de bola (±x)
const STROKE = 6 // desplazamiento máximo del centro del diafragma
const MEMBRANE = 1.2 // medio espesor del diafragma
const PERIOD = 2.6 // segundos por ciclo completo

const P = k.fitProjection(
  [...k.boxCorners(BASE, -10, 0), ...k.boxCorners({ x: -62, y: -26, w: 124, d: 26, r: 0 }, 0, 103)],
  W,
  H,
  { pad: 14, azimuth: 42 },
)

const at = (point: k.Point3) => k.iso(point, P)
const S = (paths: k.SolidPaths, style: k.SolidStyle = {}) => k.solidSvg(paths, style)
const L = (d: string, style: k.LineStyle = {}) => k.lineSvg(d, style)
const D = (points: Array<k.Flat | k.Point3>, style: { size?: number; tone?: k.Tone } = {}) => k.dotsSvg(points, style)

// --- Geometría de apoyo -----------------------------------------------------

function hull(points: k.Flat[]): k.Flat[] {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o: k.Flat, a: k.Flat, b: k.Flat) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const lower: k.Flat[] = []
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop()
    lower.push(p)
  }
  const upper: k.Flat[] = []
  for (const p of [...pts].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop()
    upper.push(p)
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)]
}

// Media pieza redonda a lo largo de x (lado y ≤ 0): tubos, tapas y bandas.
function halfRound(x0: number, x1: number, zc: number, r: number, steps = 24): string {
  const rim = (x: number) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const t = (Math.PI * i) / steps
      return at([x, -r * Math.sin(t), zc + r * Math.cos(t)])
    })
  const a = rim(x0)
  const b = rim(x1)
  const outline = k.pathOf(hull([...a, ...b]), true)
  const out: string[] = []
  out.push(`<path d="${outline}" fill="var(--anatomy-face)" stroke="none"/>`)
  // Sombra suave en la parte trasera de la superficie curva.
  const shade = k.pathOf(
    [
      ...Array.from({ length: 9 }, (_, i) => {
        const t = Math.PI * 0.45 + (Math.PI * 0.55 * i) / 8
        return at([x0, -r * Math.sin(t), zc + r * Math.cos(t)])
      }),
      ...Array.from({ length: 9 }, (_, i) => {
        const t = Math.PI - (Math.PI * 0.55 * i) / 8
        return at([x1, -r * Math.sin(t), zc + r * Math.cos(t)])
      }),
    ],
    true,
  )
  out.push(`<path d="${shade}" fill="var(--anatomy-shade-3)" stroke="none"/>`)
  // Tapa del extremo +x (mira al observador).
  out.push(`<path d="${k.pathOf(b, true)}" fill="var(--anatomy-shade-2)" stroke="none"/>`)
  out.push(L(k.pathOf(b, true), { tone: 'mid' }))
  out.push(L(outline, { tone: 'hi' }))
  return out.join('')
}

// Media circunferencia (y ≤ 0) para piezas verticales.
function halfDiscAt(cx: number, r: number, steps = 24): k.Plane[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = Math.PI + (Math.PI * i) / steps
    return [cx + Math.cos(a) * r, Math.sin(a) * r] as k.Plane
  })
}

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
const cutCircle = (cx: number, cz: number, r: number, steps = 28) =>
  k.pathOf(
    Array.from({ length: steps }, (_, i) => {
      const t = (i / steps) * Math.PI * 2
      return onCut(cx + Math.cos(t) * r, cz + Math.sin(t) * r)
    }),
    true,
  )
const mirror = (fn: (s: -1 | 1) => string) => fn(-1) + fn(1)

// --- Partes fijas -------------------------------------------------------------

function base(): string {
  const out: string[] = []
  out.push(`<path class="iso-halo" d="${k.haloOf(BASE, -10, 10, P)}"/>`)
  for (const [x, y] of k.corners(BASE, 14)) out.push(S(k.cylinder(x, y, 5, -10, 4, P, 24), { tone: 'lo' }))
  out.push(S(k.slabOf(BASE, -6, 6, P, 8, 1.6), { tone: 'lo' }))
  out.push(L(k.planOutline(k.insetPlan(BASE, 5), 0, P), { tone: 'faint' }))
  for (const [x, y] of k.corners(BASE, 10)) {
    out.push(L(k.ring(x, y, 2.2, 0, P, 16), { tone: 'lo' }))
    out.push(D([at([x, y, 0])], { size: 0.5 }))
  }
  const plate = { x: -22, y: BASE.y + BASE.d - 16, w: 44, d: 10, r: 1 }
  out.push(S(k.slabOf(plate, 0, 0.6, P, 3), { tone: 'mid', crease: 'none' }))
  for (const dy of [2.6, 5, 7.4]) {
    out.push(L(k.lineOnTop([plate.x + 4, plate.y + dy], [plate.x + plate.w - (dy === 7.4 ? 16 : 4), plate.y + dy], 0.7, P), { tone: 'lo', free: 'end' }))
  }
  return out.join('')
}

// Mitades sólidas (y ≤ 0), de atrás hacia adelante y de abajo hacia arriba.
function halves(): string {
  const out: string[] = []
  out.push(S(halfBox(-34, -26, 10, 0, 4), { tone: 'lo' }))
  out.push(S(halfBox(26, 34, 10, 0, 4), { tone: 'lo' }))
  out.push(halfRound(-62, -58, 10, 10)) // brida de succión
  out.push(halfRound(-58, 58, 10, 6)) // múltiple de entrada
  for (const s of [-1, 1]) out.push(S(k.extrude(halfDiscAt(s * HX, 7), 14, 11, P), { tone: 'mid' }))
  out.push(halfRound(-56, -28, CZ, 24)) // tapa izquierda
  out.push(halfRound(-28, -24, CZ, 26)) // abrazadera izquierda
  out.push(S(halfBox(-24, 24, 22, 20, 70), { tone: 'mid' })) // sección central de aire
  out.push(S(halfBox(-14, 14, 14, 70, 80), { tone: 'hi' })) // válvula de aire
  out.push(S(k.extrude(halfDiscAt(0, 4, 16), 80, 6, P), { tone: 'mid' })) // conexión de aire
  out.push(halfRound(24, 28, CZ, 26)) // abrazadera derecha
  out.push(halfRound(28, 56, CZ, 24)) // tapa derecha
  // Pernos de las abrazaderas sobre la superficie curva visible.
  const bolts: k.Point3[] = []
  for (const x of [-26, 26]) for (const t of [0.35, 0.95, 1.55]) bolts.push([x, -26 * Math.sin(t), CZ + 26 * Math.cos(t)])
  out.push(D(bolts, { size: 0.5, tone: 'mid' }))
  for (const s of [-1, 1]) out.push(S(k.extrude(halfDiscAt(s * HX, 7), 66, 20, P), { tone: 'mid' }))
  out.push(halfRound(-58, 58, 92, 7)) // múltiple de descarga
  out.push(halfRound(58, 62, 92, 11)) // brida de descarga
  out.push(D([[62.1, -8, 86], [62.1, -8, 98]], { size: 0.5 }))
  return out.join('')
}

// Material cortado, interiores y conductos de líquido que no se mueven.
function section(): string {
  const out: string[] = []
  const material = [
    cutRect(-58, 58, 4, 16), // múltiple de entrada
    cutRect(-62, -58, 0, 20), // brida de succión
    cutRect(-34, -26, 0, 4),
    cutRect(26, 34, 0, 4), // soportes
    mirror((s) => cutRect(s * HX - 7, s * HX + 7, 14, 25)), // cajas inferiores
    cutRect(-56, 56, 21, 69), // tapas
    cutRect(-24, 24, 20, 70), // sección central
    cutRect(-14, 14, 70, 80), // válvula de aire
    cutRect(-4, 4, 80, 86), // entrada de aire comprimido
    mirror((s) => cutRect(s * HX - 7, s * HX + 7, 65, 86)), // cajas superiores
    cutRect(-58, 58, 85, 99), // múltiple de descarga
    cutRect(58, 62, 81, 103), // brida de descarga
  ].join('')
  out.push(`<path d="${material}" fill="var(--anatomy-face)" stroke="none"/>`)
  out.push(`<path d="${material}" fill="url(#pump-hatch)" stroke="none"/>`)
  out.push(L(material, { tone: 'hi' }))

  // Huecos: conductos, cámaras, alojamiento del vástago y de la corredera.
  const liquid = [
    cutRect(-62, 58, 7, 13),
    cutRect(-58, 62, 88, 96),
    mirror((s) => cutRect(s * HX - 4.5, s * HX + 4.5, 10, CH.z0)),
    mirror((s) => cutRect(s * HX - 4.5, s * HX + 4.5, CH.z1, 90)),
  ].join('')
  const hollow = [
    liquid,
    cutRect(-WALL, -BLOCK, CH.z0, CH.z1),
    cutRect(BLOCK, WALL, CH.z0, CH.z1),
    cutRect(-BLOCK, BLOCK, 37, 41),
    cutRect(-11, 11, 73, 77),
    cutRect(-1.6, 1.6, 77, 86),
  ].join('')
  out.push(`<path d="${hollow}" fill="var(--anatomy-shade-1)" stroke="none"/>`)
  out.push(`<path d="${liquid}" fill="var(--anatomy-blue)" fill-opacity="0.16" stroke="none"/>`)
  out.push(L(hollow, { tone: 'mid' }))

  // Asientos de las bolas: anillos con un orificio central.
  const seats = mirror((s) =>
    [
      cutRect(s * HX - 4.5, s * HX - 2.6, 15, 17),
      cutRect(s * HX + 2.6, s * HX + 4.5, 15, 17),
      cutRect(s * HX - 4.5, s * HX - 2.6, 66, 68),
      cutRect(s * HX + 2.6, s * HX + 4.5, 66, 68),
    ].join(''),
  )
  out.push(`<path d="${seats}" fill="var(--anatomy-face)" stroke="none"/>`)
  out.push(`<path d="${seats}" fill="url(#pump-hatch-alt)" stroke="none"/>`)
  out.push(L(seats, { tone: 'hi' }))
  return out.join('')
}

// --- Partes que se mueven ----------------------------------------------------

// Posición del diafragma a una altura z, con el centro desplazado `d`.
const bulge = (z: number, d: number) => {
  if (z <= CH.z0 || z >= CH.z1) return 0
  const u = (z - CZ) / ((CH.z1 - CH.z0) / 2)
  return d * (1 - u * u)
}
const zs = Array.from({ length: 21 }, (_, i) => 21 + (48 * i) / 20)

function membranePath(rimX: number, d: number) {
  const back = zs.map((z) => onCut(rimX + bulge(z, d) - MEMBRANE, z))
  const front = zs.map((z) => onCut(rimX + bulge(z, d) + MEMBRANE, z)).reverse()
  return k.pathOf([...back, ...front], true)
}

function fluidPath(side: -1 | 1, d: number) {
  const rimX = side * RIM
  const wall = side * WALL
  const face = zs
    .filter((z) => z >= CH.z0 && z <= CH.z1)
    .map((z) => onCut(rimX + bulge(z, d) + side * MEMBRANE, z))
  return k.pathOf([onCut(wall, CH.z0), ...face, onCut(wall, CH.z1)], true)
}

// Placas metálicas a ambos lados del diafragma, sujetas al vástago.
function platesPath(rimX: number, d: number) {
  const c = rimX + d
  return [
    cutRect(c - MEMBRANE - 2.6, c - MEMBRANE, CZ - 9, CZ + 9),
    cutRect(c + MEMBRANE, c + MEMBRANE + 2.6, CZ - 9, CZ + 9),
  ].join('')
}

function shaftPath(d: number) {
  return cutRect(-RIM + d + MEMBRANE + 2.6, RIM + d - MEMBRANE - 2.6, CZ - 1.4, CZ + 1.4)
}

const ballPath = (x: number, z: number) => cutCircle(x, z, 3.4)
const spoolPath = (shift: number) => cutRect(-7 + shift, 7 + shift, 73.7, 76.3)

interface Pose {
  d: number // desplazamiento del vástago hacia +x
  v: number // velocidad normalizada (-1..1)
}

function poseAt(t: number): Pose {
  const w = (Math.PI * 2) / PERIOD
  return { d: STROKE * Math.sin(w * t), v: Math.cos(w * t) }
}

export function DiaphragmPumpFigure() {
  const stageRef = useRef<SVGSVGElement>(null)
  const refs = useRef<Record<string, SVGPathElement | null>>({})
  const set = (name: string) => (el: SVGPathElement | null) => {
    refs.current[name] = el
  }

  const fixed = useMemo(() => base() + halves() + section(), [])

  useEffect(() => {
    const draw = ({ d, v }: Pose) => {
      const r = refs.current
      // Izquierda aspira cuando v > 0; derecha descarga cuando v > 0.
      const suckL = Math.max(0, v)
      const suckR = Math.max(0, -v)
      r.fluidL?.setAttribute('d', fluidPath(-1, d))
      r.fluidR?.setAttribute('d', fluidPath(1, d))
      r.membraneL?.setAttribute('d', membranePath(-RIM, d))
      r.membraneR?.setAttribute('d', membranePath(RIM, d))
      r.plates?.setAttribute('d', platesPath(-RIM, d) + platesPath(RIM, d))
      r.shaft?.setAttribute('d', shaftPath(d))
      r.balls?.setAttribute(
        'd',
        [
          ballPath(-HX, 20.4 + 3 * suckL), // entrada izquierda
          ballPath(HX, 20.4 + 3 * suckR), // entrada derecha
          ballPath(-HX, 71.4 + 3 * suckR), // salida izquierda
          ballPath(HX, 71.4 + 3 * suckL), // salida derecha
        ].join(''),
      )
      r.spool?.setAttribute('d', spoolPath(3 * Math.tanh(v * 4)))
    }

    const still = matchMedia('(prefers-reduced-motion: reduce)')
    // Pose fija: a media carrera, con la cámara izquierda aspirando.
    const rest = poseAt(PERIOD * 0.08)
    draw(rest)
    if (still.matches) return

    let frame = 0
    let visible = false
    let clock = PERIOD * 0.08
    let last = 0
    const tick = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60
      last = now
      clock += dt
      draw(poseAt(clock))
      frame = visible ? requestAnimationFrame(tick) : 0
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (visible && !frame) {
          last = 0
          frame = requestAnimationFrame(tick)
        }
      },
      { rootMargin: '80px 0px' },
    )
    if (stageRef.current) observer.observe(stageRef.current)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [])

  return (
    <figure className="iso" data-theme="light">
      <svg
        ref={stageRef}
        viewBox={`0 0 ${W} ${H}`}
        className="iso-svg"
        role="img"
        aria-label="Bomba de doble diafragma en medio corte. Un vástago une los dos diafragmas; al moverse, una cámara aspira líquido por su bola de entrada mientras la otra lo descarga por su bola de salida."
      >
        <defs>
          <pattern id="pump-hatch" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="3.2" stroke="var(--anatomy-lo)" strokeWidth="0.45" />
          </pattern>
          <pattern id="pump-hatch-alt" width="2.2" height="2.2" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
            <line x1="0" y1="0" x2="0" y2="2.2" stroke="var(--anatomy-mid)" strokeWidth="0.45" />
          </pattern>
        </defs>
        <g dangerouslySetInnerHTML={{ __html: fixed }} />
        <path ref={set('fluidL')} fill="var(--anatomy-blue)" fillOpacity={0.16} stroke="none" />
        <path ref={set('fluidR')} fill="var(--anatomy-blue)" fillOpacity={0.16} stroke="none" />
        <path ref={set('shaft')} fill="var(--anatomy-face)" stroke="var(--anatomy-hi)" strokeWidth={0.6} />
        <path ref={set('plates')} fill="var(--anatomy-shade-3)" stroke="var(--anatomy-hi)" strokeWidth={0.6} />
        <path ref={set('membraneL')} fill="var(--anatomy-hi)" stroke="var(--anatomy-lit)" strokeWidth={0.6} strokeLinejoin="round" />
        <path ref={set('membraneR')} fill="var(--anatomy-hi)" stroke="var(--anatomy-lit)" strokeWidth={0.6} strokeLinejoin="round" />
        <path ref={set('balls')} fill="var(--anatomy-face)" stroke="var(--anatomy-hi)" strokeWidth={0.6} />
        <path ref={set('spool')} fill="var(--anatomy-face)" stroke="var(--anatomy-hi)" strokeWidth={0.6} />
      </svg>
    </figure>
  )
}
