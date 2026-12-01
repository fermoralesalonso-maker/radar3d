import { useCallback, useEffect, useMemo, useRef } from 'react'
import * as k from './iso/iso-kit'

// Manguera hidráulica de alta presión (dos mallas, tipo SAE 100R2AT) con su
// conexión prensada, en medio corte por el eje (y = 0).
// A la izquierda las capas están escalonadas: tubo interior, primera malla de
// acero, capa intermedia, segunda malla y cubierta. A la derecha, la conexión:
// inserto dentado dentro del tubo, casquillo (férula) por fuera, hexágono,
// rosca y nariz cónica de 37°. La animación muestra el prensado: los dados de
// la prensa cierran, el casquillo se reduce y sus dientes muerden la cubierta.
// Por convención de dibujo, los dados no se cortan.
const W = 400
const H = 250

const AX = 50
const BASE = { x: -150, y: -46, w: 200, d: 72, r: 8 }

// Capas de la manguera: radio exterior y dónde empieza cada una (escalonado).
const BORE = 11
const LAYERS = [
  { name: 'tubo', r0: BORE, r1: 15, x0: -146, fill: 'var(--anatomy-shade-2)' },
  { name: 'malla1', r0: 15, r1: 17, x0: -136, fill: 'var(--anatomy-shade-1)' },
  { name: 'intermedia', r0: 17, r1: 18.4, x0: -126, fill: 'var(--anatomy-shade-2)' },
  { name: 'malla2', r0: 18.4, r1: 20.4, x0: -116, fill: 'var(--anatomy-shade-1)' },
  { name: 'cubierta', r0: 20.4, r1: 23, x0: -104, fill: 'var(--anatomy-face)' },
] as const

const STEM = { x0: -58, collar0: -18, hex0: -12, hex1: 2, neck1: 6, thread1: 28, nose1: 32, bore: 7.6, rCollar: 12.4, rHex: 20, rNeck: 13.6, rThread: 15, rNose: 10.4 }
const HOSE_END = STEM.collar0 // la manguera topa con el collarín del inserto
const FERRULE = { x0: -60, teeth1: -20, lip0: -18, x1: -12 }
const OPEN = { rIn: 25.6, rOut: 29.6 } // casquillo sin prensar
const CRIMPED = { rIn: 21.6, rOut: 25.6 } // casquillo prensado
const TOOTH = 1.3 // altura de los dientes del casquillo
const DIE = { x0: -62, x1: -10, depth: 10, half: 7, open: 36 }
const SADDLES = [-128, -92]

const P = k.fitProjection(
  [
    ...k.boxCorners(BASE, -10, 0),
    ...k.boxCorners({ x: -142, y: -DIE.open - DIE.depth, w: 176, d: DIE.open + DIE.depth, r: 0 }, 0, AX + DIE.open + DIE.depth),
  ],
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
function halfRound(x0: number, x1: number, r: number, { cap = true, fill = 'var(--anatomy-face)', steps = 24 } = {}): string {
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
  const out = [`<path d="${outline}" fill="${fill}" stroke="none"/>`, `<path d="${shade}" fill="var(--anatomy-shade-3)" fill-opacity="0.7" stroke="none"/>`]
  if (cap) {
    out.push(`<path d="${k.pathOf(b, true)}" fill="var(--anatomy-shade-2)" stroke="none"/>`)
    out.push(L(k.pathOf(b, true), { tone: 'mid' }))
  }
  out.push(L(outline, { tone: 'hi' }))
  return out.join('')
}

// Trenzado: hélices en ambos sentidos sobre la parte visible de la mitad trasera.
function braid(x0: number, x1: number, r: number, pitch = 9): string {
  const lines: string[] = []
  const span = Math.PI * 0.62
  const advance = (pitch * span) / (Math.PI * 2)
  for (const hand of [1, -1]) {
    for (let start = x0 - advance; start < x1; start += pitch / 3) {
      const pts: k.Flat[] = []
      for (let i = 0; i <= 12; i++) {
        const t = (span * i) / 12
        const x = start + hand * ((pitch * t) / (Math.PI * 2)) + (hand < 0 ? advance : 0)
        if (x < x0 || x > x1) continue
        pts.push(at(ringPoint(x, r, t)))
      }
      if (pts.length > 1) lines.push(k.pathOf(pts))
    }
  }
  return L(lines.join(''), { tone: 'mid' })
}

const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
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
const band = (x0: number, x1: number, r0: number, r1: number) => cutRect(x0, x1, r0, r1) + cutRect(x0, x1, -r1, -r0)
const both = (fn: (sign: 1 | -1) => string) => fn(1) + fn(-1)

// Pared con dientes en su cara exterior (inserto y rosca macho).
function toothedOut(x0: number, x1: number, rIn: number, rBase: number, rTip: number, pitch: number, sign: 1 | -1) {
  const top: k.Flat[] = []
  for (let x = x0; x < x1 - 0.01; x += pitch) {
    const end = Math.min(x + pitch, x1)
    top.push(onCut(x, sign * rBase), onCut(end - 0.6, sign * rTip), onCut(end, sign * rBase))
  }
  return k.pathOf([onCut(x0, sign * rIn), ...top, onCut(x1, sign * rIn)], true)
}
// Pared con dientes en su cara interior (casquillo).
function toothedIn(x0: number, x1: number, rTip: number, rBase: number, rOut: number, pitch: number, sign: 1 | -1) {
  const bottom: k.Flat[] = []
  for (let x = x0; x < x1 - 0.01; x += pitch) {
    const end = Math.min(x + pitch, x1)
    bottom.push(onCut(x, sign * rBase), onCut(x + pitch * 0.5, sign * rTip), onCut(end, sign * rBase))
  }
  return k.pathOf([onCut(x0, sign * rOut), ...bottom, onCut(x1, sign * rOut)], true)
}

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
  const plate = { x: -70, y: BASE.y + BASE.d - 15, w: 46, d: 9, r: 1 }
  out.push(S(k.slabOf(plate, 0, 0.6, P, 3), { tone: 'mid', crease: 'none' }))
  for (const dy of [2.4, 4.6, 6.8]) {
    out.push(L(k.lineOnTop([plate.x + 4, plate.y + dy], [plate.x + plate.w - (dy > 6 ? 16 : 4), plate.y + dy], 0.7, P), { tone: 'lo', free: 'end' }))
  }
  for (const x of SADDLES) out.push(S(box(x - 5, x + 5, -14, 0, 0, AX - 23), { tone: 'lo' }))
  return out.join('')
}

// Mitades traseras de las capas de la manguera, de adentro hacia afuera.
function backs(): string {
  const out: string[] = []
  for (const layer of LAYERS) {
    out.push(halfRound(layer.x0, HOSE_END, layer.r1, { cap: false, fill: layer.fill }))
    if (layer.name.startsWith('malla')) out.push(braid(layer.x0, LAYERS[LAYERS.indexOf(layer) + 1].x0, layer.r1))
  }
  return out.join('')
}

// Mitad trasera de la conexión, delante del casquillo.
function stemBacks(): string {
  return (
    halfRound(STEM.hex0, STEM.hex1, STEM.rHex) +
    halfRound(STEM.hex1, STEM.neck1, STEM.rNeck, { cap: false }) +
    halfRound(STEM.neck1, STEM.thread1, STEM.rThread) +
    halfRound(STEM.thread1, STEM.nose1, STEM.rNose)
  )
}

// Corte de la manguera y del inserto (no cambian).
function section(): string {
  const out: string[] = []
  const bore = cutRect(LAYERS[0].x0, STEM.x0, -BORE, BORE) + cutRect(STEM.x0, STEM.nose1, -STEM.bore, STEM.bore)
  out.push(`<path d="${bore}" fill="var(--anatomy-shade-1)" stroke="none"/>`)
  out.push(`<path d="${bore}" fill="var(--anatomy-blue)" fill-opacity="0.14" stroke="none"/>`)

  for (const layer of LAYERS) {
    const d = band(layer.x0, HOSE_END, layer.r0, layer.r1)
    out.push(`<path d="${d}" fill="${layer.fill}" stroke="none"/>`)
    if (layer.name.startsWith('malla')) {
      // Alambres de la malla cortados: una fila de puntos por capa.
      const mid = (layer.r0 + layer.r1) / 2
      const dots: k.Flat[] = []
      for (let x = layer.x0 + 0.8; x < HOSE_END; x += 1.4) dots.push(onCut(x, mid), onCut(x + 0.7, -mid))
      out.push(dots.map(([px, py]) => `<circle cx="${px}" cy="${py}" r="0.55" fill="var(--anatomy-hi)"/>`).join(''))
    }
    out.push(L(d, { tone: layer.name === 'cubierta' ? 'hi' : 'mid' }))
  }

  // Inserto: espiga dentada dentro del tubo, collarín, hexágono, rosca y nariz.
  const stem = both((s) =>
    [
      toothedOut(STEM.x0, STEM.collar0, STEM.bore, BORE - 0.4, BORE + 1.1, 4, s),
      cutRect(STEM.collar0, STEM.hex0, s * STEM.bore, s * STEM.rCollar),
      cutRect(STEM.hex0, STEM.hex1, s * STEM.bore, s * STEM.rHex),
      cutRect(STEM.hex1, STEM.neck1, s * STEM.bore, s * STEM.rNeck),
      toothedOut(STEM.neck1, STEM.thread1, STEM.bore, STEM.rThread - 0.7, STEM.rThread + 0.5, 1.8, s),
      k.pathOf([onCut(STEM.thread1, s * STEM.bore), onCut(STEM.thread1, s * STEM.rThread), onCut(STEM.nose1, s * STEM.rNose), onCut(STEM.nose1, s * STEM.bore)], true),
    ].join(''),
  )
  out.push(solid(stem, 'hp-hatch'))
  out.push(L(both((s) => k.pathOf([onCut(STEM.x0, s * STEM.bore), onCut(STEM.nose1, s * STEM.bore)])), { tone: 'lit' }))
  return out.join('')
}

// --- Partes que se mueven ----------------------------------------------------

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

// Casquillo: mitad trasera y corte, según cuánto se ha prensado (0..1).
function ferrule(crimp: number): { back: string; cut: string } {
  const rIn = lerp(OPEN.rIn, CRIMPED.rIn, crimp)
  const rOut = lerp(OPEN.rOut, CRIMPED.rOut, crimp)
  let back = halfRound(FERRULE.x0, FERRULE.x1, rOut)
  // Marcas de los ocho dados: aparecen al prensar.
  if (crimp > 0.02) {
    const marks = [Math.PI / 8, (3 * Math.PI) / 8]
      .map((t) => k.pathOf([at(ringPoint(FERRULE.x0 + 3, rOut, t)), at(ringPoint(FERRULE.x1 - 3, rOut, t))]))
      .join('')
    back += `<g opacity="${crimp.toFixed(2)}">${L(marks, { tone: 'mid' })}</g>`
  }
  const cut = solid(
    both((s) =>
      [
        toothedIn(FERRULE.x0, FERRULE.teeth1, rIn - TOOTH, rIn, rOut, 4, s),
        cutRect(FERRULE.teeth1, FERRULE.lip0, s * rIn, s * rOut),
        cutRect(FERRULE.lip0, FERRULE.x1, s * (STEM.rCollar + 0.2), s * rOut),
      ].join(''),
    ),
    'hp-hatch-alt',
  )
  return { back, cut }
}

// Dados de la prensa: arriba y abajo en el plano de corte, y uno atrás.
function dies(close: number): { behind: string; front: string } {
  const r = lerp(DIE.open, CRIMPED.rOut, close)
  const behind = S(box(DIE.x0, DIE.x1, -(r + DIE.depth), -r, AX - DIE.half, AX + DIE.half), { tone: 'mid' })
  const front =
    S(box(DIE.x0, DIE.x1, -DIE.half, DIE.half, AX + r, AX + r + DIE.depth), { tone: 'hi' }) +
    S(box(DIE.x0, DIE.x1, -DIE.half, DIE.half, AX - r - DIE.depth, AX - r), { tone: 'hi' })
  return { behind, front }
}

// Ciclo de prensado: espera, cierra, sostiene, abre. Termina prensado.
const PRESS = { wait: 0.7, close: 1.1, hold: 0.6, open: 0.9 }
const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))

function poseAt(t: number): { crimp: number; close: number } {
  const closing = ease((t - PRESS.wait) / PRESS.close)
  const opening = ease((t - PRESS.wait - PRESS.close - PRESS.hold) / PRESS.open)
  return { crimp: closing, close: closing * (1 - opening) }
}
const DONE = { crimp: 1, close: 0 }

export function HighPressureHoseFigure() {
  const svgRef = useRef<SVGSVGElement>(null)
  const behindRef = useRef<SVGGElement>(null)
  const ferruleBackRef = useRef<SVGGElement>(null)
  const ferruleCutRef = useRef<SVGGElement>(null)
  const frontRef = useRef<SVGGElement>(null)
  const replayRef = useRef<() => void>(() => {})

  const layers = useMemo(() => ({ under: base(), backs: backs(), stem: stemBacks(), cut: section() }), [])

  const draw = useCallback(({ crimp, close }: { crimp: number; close: number }) => {
    const f = ferrule(crimp)
    const d = dies(close)
    if (behindRef.current) behindRef.current.innerHTML = d.behind
    if (ferruleBackRef.current) ferruleBackRef.current.innerHTML = f.back
    if (ferruleCutRef.current) ferruleCutRef.current.innerHTML = f.cut
    if (frontRef.current) frontRef.current.innerHTML = d.front
  }, [])

  useEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)')
    if (still.matches) {
      draw(DONE)
      replayRef.current = () => draw(DONE)
      return
    }
    draw({ crimp: 0, close: 0 })
    let frame = 0
    let started = false
    let clock = 0
    let last = 0
    const total = PRESS.wait + PRESS.close + PRESS.hold + PRESS.open
    const tick = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60
      last = now
      clock += dt
      draw(poseAt(clock))
      frame = clock < total ? requestAnimationFrame(tick) : 0
    }
    const play = () => {
      cancelAnimationFrame(frame)
      clock = 0
      last = 0
      frame = requestAnimationFrame(tick)
    }
    replayRef.current = play
    // Se prensa una vez, cuando la figura entra en pantalla.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started) {
          started = true
          play()
        }
      },
      { threshold: 0.4 },
    )
    if (svgRef.current) observer.observe(svgRef.current)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [draw])

  return (
    <figure className="iso" data-theme="light">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="iso-svg"
        role="img"
        aria-label="Manguera hidráulica de dos mallas en medio corte, con sus capas escalonadas: tubo interior, primera malla de acero, capa intermedia, segunda malla y cubierta. A la derecha, la conexión con inserto dentado, casquillo, hexágono, rosca y nariz de 37°. Los dados de la prensa cierran y el casquillo queda prensado sobre la cubierta."
      >
        <defs>
          <pattern id="hp-hatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="3" stroke="var(--anatomy-lo)" strokeWidth="0.45" />
          </pattern>
          <pattern id="hp-hatch-alt" width="2.2" height="2.2" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
            <line x1="0" y1="0" x2="0" y2="2.2" stroke="var(--anatomy-mid)" strokeWidth="0.45" />
          </pattern>
        </defs>
        <g dangerouslySetInnerHTML={{ __html: layers.under }} />
        <g ref={behindRef} />
        <g dangerouslySetInnerHTML={{ __html: layers.backs }} />
        <g ref={ferruleBackRef} />
        <g dangerouslySetInnerHTML={{ __html: layers.stem }} />
        <g dangerouslySetInnerHTML={{ __html: layers.cut }} />
        <g ref={ferruleCutRef} />
        <g ref={frontRef} />
      </svg>
      <button
        type="button"
        onClick={() => replayRef.current()}
        className="mt-1 rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-800"
      >
        Ver el prensado
      </button>
    </figure>
  )
}
