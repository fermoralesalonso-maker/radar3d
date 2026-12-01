import { useEffect, useMemo, useRef } from 'react'
import * as k from './iso/iso-kit'

// Ensamble de manguera para hidrocarburos en medio corte.
// De izquierda a derecha: manguera con espiral de acero, dos abrazaderas,
// niple combinado (espiga dentada dentro de la manguera, hexágono y rosca NPT),
// cople hembra de leva tipo D roscado al niple, y un adaptador macho que entra
// al cople mientras las dos palancas de leva bajan y lo traban por su ranura.
// El plano de corte pasa por el eje (y = 0) y se retira la mitad del frente.
// Por convención de dibujo, palancas, orejas y tornillos no se cortan.
const W = 400
const H = 250

const AX = 42 // altura del eje sobre la base
const BASE = { x: -144, y: -40, w: 228, d: 64, r: 8 }

const HOSE = { x0: -136, x1: -28, rOut: 22, rIn: 16 }
const HELIX = { r: 19.2, wire: 1.3, pitch: 8 }
const NIPPLE = { shank0: -74, hex0: -28, hex1: -16, thread1: 4, rBore: 12.5, rShank: 16, rHex: 20, rThread: 15.5 }
const COUPLER = { x0: -6, mouth: 8, x1: 30, rFemale: 24, rMouth: 26, rMouthIn: 21.5, slot0: 21, slot1: 26 }
const GASKET = { x0: 8, x1: 11, rIn: 16.5, rOut: 21.5 }
const ADAPTER = { plug: 19, hex: 10, thread: 16, rPlug: 21, rGroove: 19, groove0: 8, groove1: 14, rHex: 24, rThread: 16 }
const SEATED = GASKET.x1 // inicio del adaptador cuando está acoplado
const TRAVEL = 30 // distancia del adaptador cuando está fuera
const CLAMPS = [-66, -46]
const SADDLES = [-120, -96]
const PIVOT = { x: 28, dz: 30 } // eje de cada palanca, sobre y bajo el eje
const OPEN = (75 * Math.PI) / 180
const PERIOD = 6.4

const P = k.fitProjection(
  [...k.boxCorners(BASE, -10, 0), ...k.boxCorners({ x: -136, y: -26, w: 224, d: 30, r: 0 }, 0, AX + 66)],
  W,
  H,
  { pad: 12, azimuth: 42 },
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

const ringPoint = (x: number, r: number, t: number): k.Point3 => [x, -r * Math.sin(t), AX + r * Math.cos(t)]

// Media pieza redonda a lo largo de x (lado y ≤ 0), con tapa visible en +x.
function halfRound(x0: number, x1: number, r: number, { cap = true, steps = 24 } = {}): string {
  if (x1 - x0 <= 0.01) return ''
  const rim = (x: number) => Array.from({ length: steps + 1 }, (_, i) => at(ringPoint(x, r, (Math.PI * i) / steps)))
  const b = rim(x1)
  const outline = k.pathOf(hull([...rim(x0), ...b]), true)
  const shade = k.pathOf(
    [
      ...Array.from({ length: 9 }, (_, i) => at(ringPoint(x0, r, Math.PI * 0.45 + (Math.PI * 0.55 * i) / 8))),
      ...Array.from({ length: 9 }, (_, i) => at(ringPoint(x1, r, Math.PI - (Math.PI * 0.55 * i) / 8))),
    ],
    true,
  )
  const out = [
    `<path d="${outline}" fill="var(--anatomy-face)" stroke="none"/>`,
    `<path d="${shade}" fill="var(--anatomy-shade-3)" stroke="none"/>`,
  ]
  if (cap) {
    out.push(`<path d="${k.pathOf(b, true)}" fill="var(--anatomy-shade-2)" stroke="none"/>`)
    out.push(L(k.pathOf(b, true), { tone: 'mid' }))
  }
  out.push(L(outline, { tone: 'hi' }))
  return out.join('')
}

// Arco visible de un anillo sobre la mitad trasera (de arriba hacia atrás).
const backArc = (x: number, r: number, from = 0, to = Math.PI * 0.55) =>
  k.pathOf(Array.from({ length: 10 }, (_, i) => at(ringPoint(x, r, from + ((to - from) * i) / 9))))

const halfBox = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
  k.extrude(
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    z0,
    z1 - z0,
    P,
  )

// Figuras sobre el plano de corte y = 0, en coordenadas (x, radio con signo).
const onCut = (x: number, r: number) => at([x, 0, AX + r])
const cutRect = (x0: number, x1: number, r0: number, r1: number) =>
  k.pathOf([onCut(x0, r0), onCut(x1, r0), onCut(x1, r1), onCut(x0, r1)], true)
// Banda arriba y abajo del eje, entre dos radios.
const band = (x0: number, x1: number, r0: number, r1: number) => cutRect(x0, x1, r0, r1) + cutRect(x0, x1, -r1, -r0)
const cutCircle = (x: number, r: number, radius: number, steps = 14) =>
  k.pathOf(
    Array.from({ length: steps }, (_, i) => {
      const t = (i / steps) * Math.PI * 2
      return onCut(x + Math.cos(t) * radius, r + Math.sin(t) * radius)
    }),
    true,
  )
// Pared con dientes de sierra en su cara exterior (espiga y roscas).
function toothed(x0: number, x1: number, rIn: number, rBase: number, rTip: number, pitch: number, sign: 1 | -1) {
  const top: k.Flat[] = []
  for (let x = x0; x < x1 - 0.01; x += pitch) {
    const end = Math.min(x + pitch, x1)
    top.push(onCut(x, sign * rBase), onCut(end - 0.6, sign * rTip), onCut(end, sign * rBase))
  }
  return k.pathOf([onCut(x0, sign * rIn), ...top, onCut(x1, sign * rIn)], true)
}
// Pared con dientes en su cara interior (rosca hembra del cople).
function toothedInner(x0: number, x1: number, rTip: number, rBase: number, rOut: number, pitch: number, sign: 1 | -1) {
  const bottom: k.Flat[] = []
  for (let x = x0; x < x1 - 0.01; x += pitch) {
    const end = Math.min(x + pitch, x1)
    bottom.push(onCut(x, sign * rBase), onCut(x + pitch / 2, sign * rTip), onCut(end, sign * rBase))
  }
  return k.pathOf([onCut(x0, sign * rOut), ...bottom, onCut(x1, sign * rOut)], true)
}
const both = (fn: (sign: 1 | -1) => string) => fn(1) + fn(-1)

const solid = (d: string, hatch: string) =>
  `<path d="${d}" fill="var(--anatomy-face)" stroke="none"/><path d="${d}" fill="url(#${hatch})" stroke="none"/>` + L(d, { tone: 'hi' })

// --- Capas fijas -------------------------------------------------------------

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
  const plate = { x: -40, y: BASE.y + BASE.d - 15, w: 48, d: 9, r: 1 }
  out.push(S(k.slabOf(plate, 0, 0.6, P, 3), { tone: 'mid', crease: 'none' }))
  for (const dy of [2.4, 4.6, 6.8]) {
    out.push(L(k.lineOnTop([plate.x + 4, plate.y + dy], [plate.x + plate.w - (dy > 6 ? 18 : 4), plate.y + dy], 0.7, P), { tone: 'lo', free: 'end' }))
  }
  // Silletas bajo la manguera (mitad trasera).
  for (const x of SADDLES) out.push(S(halfBox(x - 5, x + 5, -14, 0, 0, AX - HOSE.rOut), { tone: 'lo' }))
  return out.join('')
}

// Mitades traseras de la manguera, abrazaderas, niple y cople.
function backs(): string {
  const out: string[] = []
  out.push(halfRound(HOSE.x0, HOSE.x1, HOSE.rOut))
  // Corrugado de la espiral sobre la cubierta.
  const rings: string[] = []
  for (let x = HOSE.x0 + 6; x < HOSE.x1 - 4; x += HELIX.pitch) {
    if (CLAMPS.some((c) => Math.abs(x - c) < 5)) continue
    rings.push(backArc(x, HOSE.rOut))
  }
  out.push(L(rings.join(''), { tone: 'faint' }))
  for (const c of CLAMPS) out.push(halfRound(c - 3, c + 3, HOSE.rOut + 2.5))
  out.push(halfRound(NIPPLE.hex0, NIPPLE.hex1, NIPPLE.rHex))
  out.push(halfRound(NIPPLE.hex1, COUPLER.x0, NIPPLE.rThread, { cap: false }))
  out.push(halfRound(COUPLER.x0, COUPLER.mouth, COUPLER.rFemale))
  out.push(halfRound(COUPLER.mouth, COUPLER.x1, COUPLER.rMouth))
  out.push(L(backArc(COUPLER.mouth + 3, COUPLER.rMouth) + backArc(COUPLER.x1 - 3, COUPLER.rMouth), { tone: 'faint' }))
  return out.join('')
}

// Corte de las piezas fijas.
function section(): string {
  const out: string[] = []
  // Interiores (pared del fondo) y producto.
  const bore = [
    cutRect(HOSE.x0, NIPPLE.shank0, -HOSE.rIn, HOSE.rIn),
    cutRect(NIPPLE.shank0, NIPPLE.thread1, -NIPPLE.rBore, NIPPLE.rBore),
    cutRect(NIPPLE.thread1, GASKET.x0, -NIPPLE.rThread - 0.8, NIPPLE.rThread + 0.8),
    cutRect(GASKET.x0, GASKET.x1, -GASKET.rIn, GASKET.rIn),
  ].join('')
  out.push(`<path d="${bore}" fill="var(--anatomy-shade-1)" stroke="none"/>`)
  out.push(`<path d="${bore}" fill="var(--anatomy-blue)" fill-opacity="0.14" stroke="none"/>`)

  // Pared de la manguera: hule, dos capas textiles, espiral de acero.
  const wall = band(HOSE.x0, HOSE.x1, HOSE.rIn, HOSE.rOut)
  out.push(`<path d="${wall}" fill="var(--anatomy-shade-2)" stroke="none"/>`)
  out.push(L(wall, { tone: 'hi' }))
  const plies = [17.4, 20.8]
    .flatMap((r) => [k.pathOf([onCut(HOSE.x0, r), onCut(HOSE.x1, r)]), k.pathOf([onCut(HOSE.x0, -r), onCut(HOSE.x1, -r)])])
    .join('')
  out.push(L(plies, { tone: 'lo' }))
  const wires: string[] = []
  for (let x = HOSE.x0 + 4; x < HOSE.x1 - 2; x += HELIX.pitch) {
    wires.push(cutCircle(x, HELIX.r, HELIX.wire))
    if (x + HELIX.pitch / 2 < HOSE.x1 - 2) wires.push(cutCircle(x + HELIX.pitch / 2, -HELIX.r, HELIX.wire))
  }
  out.push(`<path d="${wires.join('')}" fill="var(--anatomy-hi)" stroke="none"/>`)

  // Niple combinado: espiga dentada, hexágono y rosca macho.
  const nipple = both((s) =>
    [
      toothed(NIPPLE.shank0, NIPPLE.hex0, NIPPLE.rBore, NIPPLE.rShank - 0.4, NIPPLE.rShank + 0.9, 6, s),
      cutRect(NIPPLE.hex0, NIPPLE.hex1, s * NIPPLE.rBore, s * NIPPLE.rHex),
      toothed(NIPPLE.hex1, NIPPLE.thread1, NIPPLE.rBore, NIPPLE.rThread - 0.6, NIPPLE.rThread + 0.6, 2.5, s),
    ].join(''),
  )
  out.push(solid(nipple, 'hose-hatch'))
  out.push(L(both((s) => cutRect(NIPPLE.shank0, NIPPLE.hex1, s * NIPPLE.rBore, s * NIPPLE.rBore)), { tone: 'lit' }))

  // Cople hembra tipo D: rosca hembra, asiento y boca con ranura para la leva.
  const coupler = both((s) =>
    [
      toothedInner(COUPLER.x0, NIPPLE.thread1, NIPPLE.rThread + 0.6, NIPPLE.rThread + 1.2, COUPLER.rFemale, 2.5, s),
      cutRect(NIPPLE.thread1, COUPLER.mouth, s * (NIPPLE.rThread + 0.8), s * COUPLER.rFemale),
      cutRect(COUPLER.mouth, COUPLER.slot0, s * COUPLER.rMouthIn, s * COUPLER.rMouth),
      cutRect(COUPLER.slot1, COUPLER.x1, s * COUPLER.rMouthIn, s * COUPLER.rMouth),
    ].join(''),
  )
  out.push(solid(coupler, 'hose-hatch-alt'))

  // Empaque del cople (hule).
  const gasket = band(GASKET.x0, GASKET.x1, GASKET.rIn, GASKET.rOut)
  out.push(`<path d="${gasket}" fill="var(--anatomy-hi)" stroke="none"/>`)

  // Abrazaderas cortadas.
  out.push(solid(CLAMPS.map((c) => band(c - 3, c + 3, HOSE.rOut, HOSE.rOut + 2.5)).join(''), 'hose-hatch'))
  // Silletas cortadas.
  out.push(solid(SADDLES.map((x) => cutRect(x - 5, x + 5, -AX, -HOSE.rOut)).join(''), 'hose-hatch'))
  return out.join('')
}

// Orejas de las abrazaderas con su tornillo, y orejas traseras de las palancas.
function lugs(): string {
  const out: string[] = []
  for (const c of CLAMPS) {
    out.push(S(halfBox(c - 3, c + 3, -6, 6, AX + HOSE.rOut + 2.5, AX + HOSE.rOut + 9), { tone: 'mid' }))
    out.push(S(k.cylinder(c, 0, 2.2, AX + HOSE.rOut + 9, 2, P, 6, 0.2), { tone: 'hi' }))
    out.push(D([at([c, 0, AX + HOSE.rOut + 11])], { size: 0.45, tone: 'hi' }))
  }
  return out.join('')
}

function ears(y0: number, y1: number): string {
  const out: string[] = []
  for (const s of [1, -1]) {
    const z0 = s > 0 ? AX + COUPLER.rMouth - 1 : AX - PIVOT.dz - 4
    const z1 = s > 0 ? AX + PIVOT.dz + 4 : AX - COUPLER.rMouth + 1
    out.push(S(halfBox(PIVOT.x - 4, PIVOT.x + 4, y0, y1, z0, z1), { tone: 'mid' }))
  }
  if (y0 > 0) {
    out.push(D([at([PIVOT.x, y1, AX + PIVOT.dz]), at([PIVOT.x, y1, AX - PIVOT.dz])], { size: 0.7, tone: 'hi' }))
  }
  return out.join('')
}

// --- Partes que se mueven ----------------------------------------------------

// Adaptador macho: mitad trasera visible fuera del cople.
function adapterBack(x: number): string {
  const plugEnd = x + ADAPTER.plug
  const hexEnd = plugEnd + ADAPTER.hex
  return (
    halfRound(Math.max(x, COUPLER.x1), plugEnd, ADAPTER.rPlug, { cap: false }) +
    halfRound(plugEnd, hexEnd, ADAPTER.rHex) +
    halfRound(hexEnd, hexEnd + ADAPTER.thread, ADAPTER.rThread)
  )
}

function adapterSection(x: number): string {
  const plugEnd = x + ADAPTER.plug
  const hexEnd = plugEnd + ADAPTER.hex
  const end = hexEnd + ADAPTER.thread
  const out: string[] = []
  const bore = cutRect(GASKET.x1, x, -COUPLER.rMouthIn, COUPLER.rMouthIn) + cutRect(x, end, -NIPPLE.rBore, NIPPLE.rBore)
  out.push(`<path d="${bore}" fill="var(--anatomy-shade-1)" stroke="none"/>`)
  // El producto llena el paso del adaptador; el hueco entre empaque y adaptador es aire.
  out.push(`<path d="${cutRect(x, end, -NIPPLE.rBore, NIPPLE.rBore)}" fill="var(--anatomy-blue)" fill-opacity="0.14" stroke="none"/>`)
  const body = both((s) =>
    [
      cutRect(x, x + ADAPTER.groove0, s * NIPPLE.rBore, s * ADAPTER.rPlug),
      cutRect(x + ADAPTER.groove0, x + ADAPTER.groove1, s * NIPPLE.rBore, s * ADAPTER.rGroove),
      cutRect(x + ADAPTER.groove1, plugEnd, s * NIPPLE.rBore, s * ADAPTER.rPlug),
      cutRect(plugEnd, hexEnd, s * NIPPLE.rBore, s * ADAPTER.rHex),
      toothed(hexEnd, end, NIPPLE.rBore, ADAPTER.rThread - 0.6, ADAPTER.rThread + 0.6, 2.5, s),
    ].join(''),
  )
  out.push(solid(body, 'hose-hatch-alt'))
  return out.join('')
}

// Palanca de leva como prisma (grosor en y) girando alrededor de su eje.
// Perfil en coordenadas locales (u a lo largo de la palanca, w hacia afuera).
// La leva queda entre u = 2.2 y 6.6, para caer en la ranura del adaptador.
const LEVER: Array<[number, number]> = [
  [-4, 4],
  [33, 4],
  [35, 2],
  [33, 0],
  [7.6, 0],
  [6.6, -5],
  [5.6, -9.6],
  [3.4, -9.6],
  [2.2, -5],
  [1, 0],
  [-4, 0],
]

function leverSvg(sign: 1 | -1, angle: number): string {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const world = (u: number, w: number, y: number): k.Point3 => {
    const ur = u * c - w * s
    const wr = u * s + w * c
    return [PIVOT.x - ur, y, AX + sign * (PIVOT.dz + wr)]
  }
  const back = LEVER.map(([u, w]) => world(u, w, -3.5))
  const front = LEVER.map(([u, w]) => world(u, w, 3.5))
  const quads = LEVER.map((_, i) => {
    const j = (i + 1) % LEVER.length
    const pts = [back[i], back[j], front[j], front[i]]
    const mid: k.Point3 = [
      (pts[0][0] + pts[1][0]) / 2,
      0,
      (pts[0][2] + pts[1][2]) / 2,
    ]
    return { d: k.pathOf(pts.map(at), true), depth: k.depthOf(mid, P) }
  }).sort((a, b) => a.depth - b.depth)
  const out = [`<path d="${k.pathOf(back.map(at), true)}" fill="var(--anatomy-shade-2)" stroke="var(--anatomy-hi)" stroke-width="0.5"/>`]
  for (const q of quads) out.push(`<path d="${q.d}" fill="var(--anatomy-shade-1)" stroke="var(--anatomy-hi)" stroke-width="0.5" stroke-linejoin="round"/>`)
  out.push(`<path d="${k.pathOf(front.map(at), true)}" fill="var(--anatomy-face)" stroke="var(--anatomy-lit)" stroke-width="0.7" stroke-linejoin="round"/>`)
  // Anillo de la palanca para jalarla.
  const ring = world(31, 2, 3.6)
  out.push(`<circle cx="${at(ring)[0]}" cy="${at(ring)[1]}" r="1.1" fill="var(--anatomy-paper)" stroke="var(--anatomy-hi)" stroke-width="0.5"/>`)
  return out.join('')
}

interface Pose {
  x: number // inicio del adaptador
  angle: number // apertura de las palancas
}

const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))

function poseAt(time: number): Pose {
  const t = (time % PERIOD) / PERIOD
  // Fuera y abierto → entra → cierra → acoplado → abre → sale.
  const slideIn = ease((t - 0.12) / 0.2)
  const close = ease((t - 0.36) / 0.12)
  const open = ease((t - 0.72) / 0.1)
  const slideOut = ease((t - 0.84) / 0.14)
  const x = SEATED + TRAVEL * (1 - slideIn + slideOut)
  const angle = OPEN * (1 - close + open)
  return { x, angle }
}

const SEATED_POSE: Pose = { x: SEATED, angle: 0 }

export function HoseAssemblyFigure() {
  const svgRef = useRef<SVGSVGElement>(null)
  const backRef = useRef<SVGGElement>(null)
  const cutRef = useRef<SVGGElement>(null)
  const leverRef = useRef<SVGGElement>(null)

  const layers = useMemo(
    () => ({ under: base() + backs() + ears(-7, -4), cut: section(), lugs: lugs(), front: ears(4, 7) }),
    [],
  )

  useEffect(() => {
    const draw = ({ x, angle }: Pose) => {
      if (backRef.current) backRef.current.innerHTML = adapterBack(x)
      if (cutRef.current) cutRef.current.innerHTML = adapterSection(x)
      if (leverRef.current) leverRef.current.innerHTML = leverSvg(1, angle) + leverSvg(-1, angle)
    }
    const still = matchMedia('(prefers-reduced-motion: reduce)')
    draw(SEATED_POSE)
    if (still.matches) return

    let frame = 0
    let visible = false
    let clock = PERIOD * 0.5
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
    if (svgRef.current) observer.observe(svgRef.current)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [])

  return (
    <figure className="iso" data-theme="light">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="iso-svg"
        role="img"
        aria-label="Ensamble de manguera para hidrocarburos en medio corte: manguera con espiral de acero, dos abrazaderas, niple combinado con espiga dentada dentro de la manguera, cople hembra de leva roscado al niple y un adaptador macho que entra al cople mientras las palancas de leva se cierran sobre su ranura."
      >
        <defs>
          <pattern id="hose-hatch" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="3.2" stroke="var(--anatomy-lo)" strokeWidth="0.45" />
          </pattern>
          <pattern id="hose-hatch-alt" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
            <line x1="0" y1="0" x2="0" y2="2.4" stroke="var(--anatomy-mid)" strokeWidth="0.45" />
          </pattern>
        </defs>
        <g dangerouslySetInnerHTML={{ __html: layers.under }} />
        <g ref={backRef} />
        <g dangerouslySetInnerHTML={{ __html: layers.cut }} />
        <g ref={cutRef} />
        <g dangerouslySetInnerHTML={{ __html: layers.lugs }} />
        <g ref={leverRef} />
        <g dangerouslySetInnerHTML={{ __html: layers.front }} />
      </svg>
    </figure>
  )
}
