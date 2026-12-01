import { useEffect, useMemo, useRef } from 'react'
import * as k from './iso/iso-kit'
import { both, makeSection } from './iso/section'

// Cople rápido de leva (camlock) en medio corte por el eje (y = 0).
// A la izquierda, el cople hembra tipo C (boca con empaque y dos palancas de
// leva, espiga dentada para manguera). A la derecha, el adaptador macho tipo E
// (punta con ranura, espiga para manguera) sobre un carro que corre en un riel
// con regla. La animación: el adaptador entra hasta tocar el empaque, las
// palancas bajan, sus levas pasan por las ranuras del cople, caen en la ranura
// del adaptador y lo jalan contra el empaque, que se comprime. Luego se abre.
// Por convención de dibujo, palancas, orejas y pernos no se cortan.
const W = 400
const H = 270

const AX = 60
const BASE = { x: -100, y: -40, w: 214, d: 74, r: 8 }

const COUPLER = { shank0: -92, collar0: -44, wall0: -36, mouth0: -32, x1: 4, bore: 11, rCollar: 18, rBody: 25, rMouth: 20.5 }
const SLOT = { x0: -12.6, x1: -7 } // ranura de la leva en la pared de la boca
const SHANK = { base: 13.6, tip: 15, pitch: 6 }
const GASKET = { rIn: 14, free: -27, squeezed: -28.2 }
const ADAPTER = { plug: 28, groove0: 14, groove1: 20, collar: 8, shank: 48, rPlug: 20, rGroove: 18, rCollar: 23 }
const OUT = 8 // inicio del adaptador cuando está fuera del cople
const PIVOT = { x: -6, r: 26.8, scale: 0.8 }
const OPEN = (78 * Math.PI) / 180
const SADDLE = -76
const RAIL = { x0: -40, x1: 104, y0: -16, y1: -12, h: 3 }
const RULER = { x0: -36, x1: 100, y: 20, d: 6 }
const PERIOD = 6.4

const P = k.fitProjection(
  [...k.boxCorners(BASE, -10, 0), ...k.boxCorners({ x: -92, y: -24, w: 186, d: 24, r: 0 }, 0, AX + 56)],
  W,
  H,
  { pad: 12, azimuth: 42 },
)

const X = makeSection(P, AX)
const S = (paths: k.SolidPaths, style: k.SolidStyle = {}) => k.solidSvg(paths, style)
const D = (points: Array<k.Flat | k.Point3>, style: { size?: number; tone?: k.Tone } = {}) => k.dotsSvg(points, style)

// --- Partes fijas -------------------------------------------------------------

function base(): string {
  const out: string[] = []
  out.push(`<path class="iso-halo" d="${k.haloOf(BASE, -10, 10, P)}"/>`)
  for (const [x, y] of k.corners(BASE, 14)) out.push(S(k.cylinder(x, y, 5, -10, 4, P, 24), { tone: 'lo' }))
  out.push(S(k.slabOf(BASE, -6, 6, P, 8, 1.6), { tone: 'lo' }))
  out.push(X.L(k.planOutline(k.insetPlan(BASE, 5), 0, P), { tone: 'faint' }))
  for (const [x, y] of k.corners(BASE, 10)) {
    out.push(X.L(k.ring(x, y, 2.2, 0, P, 16), { tone: 'lo' }))
    out.push(D([X.at([x, y, 0])], { size: 0.5 }))
  }
  // Regla a lo largo del recorrido del carro.
  const strip = { x: RULER.x0, y: RULER.y, w: RULER.x1 - RULER.x0, d: RULER.d, r: 1 }
  out.push(S(k.slabOf(strip, 0, 0.6, P, 3), { tone: 'lo', crease: 'none' }))
  const ticks = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 4, 5, strip.y + 0.8, 0.6, [1.8, 3.4], P)
  out.push(X.L(ticks.minor, { tone: 'lo' }), X.L(ticks.major, { tone: 'mid' }))
  out.push(D([X.at([strip.x + 2, strip.y + 3, 0.6]), X.at([strip.x + strip.w - 2, strip.y + 3, 0.6])], { size: 0.4 }))
  // Riel trasero con sus tornillos y topes.
  out.push(S(X.box(RAIL.x0, RAIL.x1, RAIL.y0, RAIL.y1, 0, RAIL.h), { tone: 'mid' }))
  out.push(D([RAIL.x0 + 6, (RAIL.x0 + RAIL.x1) / 2, RAIL.x1 - 6].map((x) => X.at([x, (RAIL.y0 + RAIL.y1) / 2, RAIL.h])), { size: 0.4 }))
  out.push(S(X.box(RAIL.x1, RAIL.x1 + 4, RAIL.y0 - 2, RAIL.y1 + 2, 0, 7), { tone: 'mid' }))
  // Silleta fija bajo la espiga del cople (mitad trasera).
  out.push(S(X.box(SADDLE - 5, SADDLE + 5, -12, 0, 0, AX - SHANK.base), { tone: 'lo' }))
  return out.join('')
}

// Orejas de las palancas: y0..y1 a un lado del plano de corte.
function ears(y0: number, y1: number): string {
  const out: string[] = []
  for (const s of [1, -1] as const) {
    const z0 = s > 0 ? AX + COUPLER.rBody - 1 : AX - PIVOT.r - 4
    const z1 = s > 0 ? AX + PIVOT.r + 4 : AX - COUPLER.rBody + 1
    out.push(S(X.box(PIVOT.x - 4, PIVOT.x + 4, y0, y1, z0, z1), { tone: 'mid' }))
  }
  if (y0 > 0) out.push(D([X.at([PIVOT.x, y1, AX + PIVOT.r]), X.at([PIVOT.x, y1, AX - PIVOT.r])], { size: 0.7, tone: 'hi' }))
  return out.join('')
}

function couplerBack(): string {
  const out: string[] = []
  out.push(X.halfRound(COUPLER.shank0, COUPLER.collar0, SHANK.tip, { cap: false }))
  // Dientes de la espiga: anillos sobre la mitad trasera.
  const rings: string[] = []
  for (let x = COUPLER.shank0 + SHANK.pitch; x < COUPLER.collar0; x += SHANK.pitch) rings.push(X.backArc(x - 0.6, SHANK.tip, 0, Math.PI * 0.5))
  out.push(X.L(rings.join(''), { tone: 'lo' }))
  out.push(X.halfRound(COUPLER.collar0, COUPLER.wall0, COUPLER.rCollar))
  out.push(X.halfRound(COUPLER.wall0, COUPLER.x1, COUPLER.rBody))
  out.push(X.L(X.backArc(COUPLER.wall0 + 3, COUPLER.rBody) + X.backArc(COUPLER.x1 - 3, COUPLER.rBody), { tone: 'faint' }))
  return out.join('')
}

function couplerCut(): string {
  const out: string[] = []
  const bore = X.cutRect(COUPLER.shank0, COUPLER.mouth0, -COUPLER.bore, COUPLER.bore)
  out.push(`<path d="${bore}" fill="var(--anatomy-shade-1)" stroke="none"/>`)
  out.push(`<path d="${bore}" fill="var(--anatomy-blue)" fill-opacity="0.14" stroke="none"/>`)
  const body = both((s) =>
    [
      X.toothedOut(COUPLER.shank0, COUPLER.collar0, COUPLER.bore, SHANK.base, SHANK.tip, SHANK.pitch, s),
      X.cutRect(COUPLER.collar0, COUPLER.wall0, s * COUPLER.bore, s * COUPLER.rCollar),
      X.cutRect(COUPLER.wall0, COUPLER.mouth0, s * COUPLER.bore, s * COUPLER.rBody),
      X.cutRect(COUPLER.mouth0, SLOT.x0, s * COUPLER.rMouth, s * COUPLER.rBody),
      X.cutRect(SLOT.x1, COUPLER.x1, s * COUPLER.rMouth, s * COUPLER.rBody),
    ].join(''),
  )
  out.push(X.solid(body, 'cam-hatch'))
  out.push(X.solid(X.cutRect(SADDLE - 5, SADDLE + 5, -AX, -SHANK.base), 'cam-hatch'))
  return out.join('')
}

// --- Partes que se mueven ----------------------------------------------------

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

function adapterBack(x: number): string {
  const plugEnd = x + ADAPTER.plug
  const collarEnd = plugEnd + ADAPTER.collar
  const end = collarEnd + ADAPTER.shank
  const cx = x + 62
  const out: string[] = []
  // Carro sobre el riel, con su poste en V bajo la espiga.
  out.push(S(X.box(cx - 12, cx + 12, -18, 0, RAIL.h, RAIL.h + 4), { tone: 'mid' }))
  out.push(S(X.box(cx - 5, cx + 5, -9, 0, RAIL.h + 4, AX - SHANK.base), { tone: 'lo' }))
  out.push(X.halfRound(Math.max(x, COUPLER.x1), plugEnd, ADAPTER.rPlug, { cap: false }))
  out.push(X.halfRound(plugEnd, collarEnd, ADAPTER.rCollar))
  out.push(X.halfRound(collarEnd, end, SHANK.tip))
  const rings: string[] = []
  for (let r = collarEnd + SHANK.pitch; r < end; r += SHANK.pitch) rings.push(X.backArc(r - 0.6, SHANK.tip, 0, Math.PI * 0.5))
  out.push(X.L(rings.join(''), { tone: 'lo' }))
  return out.join('')
}

function adapterCut(x: number, gasketEnd: number): string {
  const plugEnd = x + ADAPTER.plug
  const collarEnd = plugEnd + ADAPTER.collar
  const end = collarEnd + ADAPTER.shank
  const cx = x + 62
  const out: string[] = []
  // Huecos: dentro del empaque, entre empaque y adaptador (aire) y el paso del adaptador.
  const air = X.cutRect(COUPLER.mouth0, gasketEnd, -GASKET.rIn, GASKET.rIn) + X.cutRect(gasketEnd, x, -COUPLER.rMouth, COUPLER.rMouth)
  out.push(`<path d="${air}" fill="var(--anatomy-shade-1)" stroke="none"/>`)
  // Con el adaptador asentado en el empaque, el producto ya pasa por ahí.
  const sealed = Math.max(0, Math.min(1, (GASKET.free + 0.4 - x) / 0.4))
  if (sealed > 0) out.push(`<path d="${air}" fill="var(--anatomy-blue)" fill-opacity="${(0.14 * sealed).toFixed(3)}" stroke="none"/>`)
  const flow = X.cutRect(x, end, -COUPLER.bore, COUPLER.bore)
  out.push(`<path d="${flow}" fill="var(--anatomy-shade-1)" stroke="none"/>`)
  out.push(`<path d="${flow}" fill="var(--anatomy-blue)" fill-opacity="0.14" stroke="none"/>`)
  // Empaque de hule, más angosto cuando lo comprimen.
  out.push(`<path d="${X.band(COUPLER.mouth0, gasketEnd, GASKET.rIn, COUPLER.rMouth)}" fill="var(--anatomy-hi)" stroke="none"/>`)
  const body = both((s) =>
    [
      X.cutRect(x, x + ADAPTER.groove0, s * COUPLER.bore, s * ADAPTER.rPlug),
      X.cutRect(x + ADAPTER.groove0, x + ADAPTER.groove1, s * COUPLER.bore, s * ADAPTER.rGroove),
      X.cutRect(x + ADAPTER.groove1, plugEnd, s * COUPLER.bore, s * ADAPTER.rPlug),
      X.cutRect(plugEnd, collarEnd, s * COUPLER.bore, s * ADAPTER.rCollar),
      X.toothedOut(collarEnd, end, COUPLER.bore, SHANK.base, SHANK.tip, SHANK.pitch, s),
    ].join(''),
  )
  out.push(X.solid(body, 'cam-hatch-alt'))
  out.push(X.solid(X.cutRect(cx - 12, cx + 12, -AX + RAIL.h, -AX + RAIL.h + 4) + X.cutRect(cx - 5, cx + 5, -AX + RAIL.h + 4, -SHANK.base), 'cam-hatch'))
  return out.join('')
}

interface Pose {
  x: number // inicio del adaptador
  gasket: number // cara del empaque que toca al adaptador
  angle: number // apertura de las palancas
}

const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))

function poseAt(time: number): Pose {
  const t = (time % PERIOD) / PERIOD
  const slideIn = ease((t - 0.1) / 0.24) * (1 - ease((t - 0.86) / 0.13))
  const lock = ease((t - 0.38) / 0.14) * (1 - ease((t - 0.74) / 0.1))
  const touch = lerp(OUT, GASKET.free, slideIn)
  const x = lerp(touch, GASKET.squeezed, lock)
  // El empaque sigue a la cara del adaptador solo cuando este lo empuja.
  return { x, gasket: Math.min(GASKET.free, x), angle: OPEN * (1 - lock) }
}

const LOCKED: Pose = { x: GASKET.squeezed, gasket: GASKET.squeezed, angle: 0 }

export function CamlockFigure() {
  const svgRef = useRef<SVGSVGElement>(null)
  const backRef = useRef<SVGGElement>(null)
  const cutRef = useRef<SVGGElement>(null)
  const leverRef = useRef<SVGGElement>(null)

  const layers = useMemo(
    () => ({ under: base() + ears(-7, -4) + couplerBack(), cut: couplerCut(), front: ears(4, 7) }),
    [],
  )

  useEffect(() => {
    const draw = ({ x, gasket, angle }: Pose) => {
      if (backRef.current) backRef.current.innerHTML = adapterBack(x)
      if (cutRef.current) cutRef.current.innerHTML = adapterCut(x, gasket)
      if (leverRef.current) {
        leverRef.current.innerHTML = X.lever(PIVOT.x, PIVOT.r, 1, angle, PIVOT.scale) + X.lever(PIVOT.x, PIVOT.r, -1, angle, PIVOT.scale)
      }
    }
    const still = matchMedia('(prefers-reduced-motion: reduce)')
    draw(LOCKED)
    if (still.matches) return

    let frame = 0
    let visible = false
    let clock = PERIOD * 0.6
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
        aria-label="Cople rápido de leva en medio corte: cople hembra con empaque y dos palancas, y adaptador macho con ranura sobre un carro con riel. El adaptador entra, las palancas bajan, las levas caen en la ranura y lo jalan contra el empaque, que se comprime."
      >
        <defs>
          <pattern id="cam-hatch" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="3.2" stroke="var(--anatomy-lo)" strokeWidth="0.45" />
          </pattern>
          <pattern id="cam-hatch-alt" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
            <line x1="0" y1="0" x2="0" y2="2.4" stroke="var(--anatomy-mid)" strokeWidth="0.45" />
          </pattern>
        </defs>
        <g dangerouslySetInnerHTML={{ __html: layers.under }} />
        <g ref={backRef} />
        <g dangerouslySetInnerHTML={{ __html: layers.cut }} />
        <g ref={cutRef} />
        <g ref={leverRef} />
        <g dangerouslySetInnerHTML={{ __html: layers.front }} />
      </svg>
    </figure>
  )
}
