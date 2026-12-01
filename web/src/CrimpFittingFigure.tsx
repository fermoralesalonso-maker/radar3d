import { useCallback, useMemo, useRef } from 'react'
import * as k from './iso/iso-kit'
import { Hatches } from './iso/Hatches'
import { both, makeSection } from './iso/section'
import { ease, lerp, useFigureLoop } from './iso/useFigureLoop'

// Conexión prensable para manguera hidráulica, antes de prensar, en medio
// corte (y = 0). La conexión (inserto dentado, casquillo, hexágono, rosca y
// nariz de 37°) está fija en su soporte. Un tramo de manguera de dos mallas
// entra hasta topar con el collarín; la marca de inserción pintada en la
// cubierta queda justo en la boca del casquillo. Luego sale y se repite.
const W = 400
const H = 220
const AX = 34
const BASE = { x: -150, y: -38, w: 206, d: 62, r: 8 }

const BORE = 11
const LAYERS = [
  { r0: BORE, r1: 15, step: 0, fill: 'var(--anatomy-shade-2)' },
  { r0: 15, r1: 17, step: 7, fill: 'var(--anatomy-shade-1)' },
  { r0: 17, r1: 18.4, step: 14, fill: 'var(--anatomy-shade-2)' },
  { r0: 18.4, r1: 20.4, step: 21, fill: 'var(--anatomy-shade-1)' },
  { r0: 20.4, r1: 23, step: 28, fill: 'var(--anatomy-face)' },
]
const HOSE_LEN = 78
const STEM = { x0: -58, collar0: -18, hex0: -12, hex1: 2, neck1: 6, thread1: 26, nose1: 30, bore: 7.6, rCollar: 12.4, rHex: 20, rNeck: 13.6, rThread: 15, rNose: 10.4 }
const FERRULE = { x0: -60, teeth1: -20, x1: -12, rIn: 25.6, rOut: 29.6, tooth: 1.3 }
const DEPTH = STEM.collar0 - FERRULE.x0 // la marca queda a esta distancia del extremo
const TRAVEL = 52
const PERIOD = 5.2

const P = k.fitProjection(
  [...k.boxCorners(BASE, -10, 0), ...k.boxCorners({ x: -140, y: -30, w: 172, d: 30, r: 0 }, 0, AX + 30)],
  W,
  H,
  { pad: 12, azimuth: 42 },
)
const X = makeSection(P, AX)

// --- Conexión fija -----------------------------------------------------------

function under(id: string): string {
  const out = [X.bench(BASE, -60)]
  // Soporte en V bajo la rosca y otro bajo el casquillo.
  const s1 = X.saddle(16, STEM.rThread, 5, `${id}-hatch`)
  const s2 = X.saddle(-36, FERRULE.rOut, 6, `${id}-hatch`)
  out.push(s1.back, s2.back)
  return out.join('')
}

function fittingBack(): string {
  return (
    X.halfRound(FERRULE.x0, FERRULE.x1, FERRULE.rOut) +
    X.L(X.backArc(FERRULE.x0 + 3, FERRULE.rOut) + X.backArc(FERRULE.x1 - 3, FERRULE.rOut), { tone: 'faint' }) +
    X.halfRound(STEM.hex0, STEM.hex1, STEM.rHex) +
    X.halfRound(STEM.hex1, STEM.neck1, STEM.rNeck, { cap: false }) +
    X.halfRound(STEM.neck1, STEM.thread1, STEM.rThread) +
    X.halfRound(STEM.thread1, STEM.nose1, STEM.rNose)
  )
}

function fittingCut(id: string): string {
  const out: string[] = []
  const bore = X.cutRect(STEM.x0, STEM.nose1, -STEM.bore, STEM.bore)
  out.push(`<path d="${bore}" fill="var(--anatomy-shade-1)" stroke="none"/>`)
  const stem = both((s) =>
    [
      X.toothedOut(STEM.x0, STEM.collar0, STEM.bore, BORE - 0.4, BORE + 1.1, 4, s),
      X.cutRect(STEM.collar0, STEM.hex0, s * STEM.bore, s * STEM.rCollar),
      X.cutRect(STEM.hex0, STEM.hex1, s * STEM.bore, s * STEM.rHex),
      X.cutRect(STEM.hex1, STEM.neck1, s * STEM.bore, s * STEM.rNeck),
      X.toothedOut(STEM.neck1, STEM.thread1, STEM.bore, STEM.rThread - 0.7, STEM.rThread + 0.5, 1.8, s),
      k.pathOf([X.onCut(STEM.thread1, s * STEM.bore), X.onCut(STEM.thread1, s * STEM.rThread), X.onCut(STEM.nose1, s * STEM.rNose), X.onCut(STEM.nose1, s * STEM.bore)], true),
    ].join(''),
  )
  out.push(X.solid(stem, `${id}-hatch`))
  const ferrule = both((s) =>
    [
      X.toothedIn(FERRULE.x0, FERRULE.teeth1, FERRULE.rIn - FERRULE.tooth, FERRULE.rIn, FERRULE.rOut, 4, s),
      X.cutRect(FERRULE.teeth1, STEM.collar0, s * FERRULE.rIn, s * FERRULE.rOut),
      X.cutRect(STEM.collar0, FERRULE.x1, s * (STEM.rCollar + 0.2), s * FERRULE.rOut),
    ].join(''),
  )
  out.push(X.solid(ferrule, `${id}-alt`))
  out.push(X.saddle(16, STEM.rThread, 5, `${id}-hatch`).cut, X.saddle(-36, FERRULE.rOut, 6, `${id}-hatch`).cut)
  return out.join('')
}

// --- Manguera que entra ------------------------------------------------------

function hoseBack(end: number): string {
  const start = end - HOSE_LEN
  const out: string[] = []
  for (const layer of LAYERS) out.push(X.halfRound(start + layer.step, end, layer.r1, { cap: false, fill: layer.fill }))
  // Marca de inserción pintada sobre la cubierta.
  out.push(X.L(X.backArc(end - DEPTH, LAYERS[4].r1, 0, Math.PI * 0.6), { tone: 'lit' }))
  return out.join('')
}

function hoseCut(end: number): string {
  const start = end - HOSE_LEN
  const out: string[] = []
  const bore = X.cutRect(start, end, -BORE, BORE)
  out.push(`<path d="${bore}" fill="var(--anatomy-shade-1)" stroke="none"/>`)
  for (const [i, layer] of LAYERS.entries()) {
    const d = X.band(start + layer.step, end, layer.r0, layer.r1)
    out.push(`<path d="${d}" fill="${layer.fill}" stroke="none"/>`)
    if (i === 1 || i === 3) {
      const mid = (layer.r0 + layer.r1) / 2
      const dots: string[] = []
      for (let x = start + layer.step + 0.8; x < end; x += 1.4) {
        const [ax, ay] = X.onCut(x, mid)
        const [bx, by] = X.onCut(x + 0.7, -mid)
        dots.push(`<circle cx="${ax}" cy="${ay}" r="0.55"/><circle cx="${bx}" cy="${by}" r="0.55"/>`)
      }
      out.push(`<g fill="var(--anatomy-hi)">${dots.join('')}</g>`)
    }
    out.push(X.L(d, { tone: i === 4 ? 'hi' : 'mid' }))
  }
  // La marca también se ve en el corte, atravesando la cubierta.
  const m = end - DEPTH
  out.push(X.L(k.pathOf([X.onCut(m, LAYERS[4].r0), X.onCut(m, LAYERS[4].r1)]) + k.pathOf([X.onCut(m, -LAYERS[4].r0), X.onCut(m, -LAYERS[4].r1)]), { tone: 'lit' }))
  return out.join('')
}

function endAt(time: number): number {
  const t = (time % PERIOD) / PERIOD
  const inside = ease((t - 0.12) / 0.33) * (1 - ease((t - 0.8) / 0.17))
  return lerp(STEM.collar0 - TRAVEL, STEM.collar0, inside)
}

export function CrimpFittingFigure() {
  const id = 'crimp'
  const svgRef = useRef<SVGSVGElement>(null)
  const backRef = useRef<SVGGElement>(null)
  const cutRef = useRef<SVGGElement>(null)
  const art = useMemo(() => ({ under: under(id), back: fittingBack(), cut: fittingCut(id) }), [])
  const draw = useCallback((time: number) => {
    const end = endAt(time)
    if (backRef.current) backRef.current.innerHTML = hoseBack(end)
    if (cutRef.current) cutRef.current.innerHTML = hoseCut(end)
  }, [])
  useFigureLoop(svgRef, draw, PERIOD * 0.6)

  return (
    <figure className="iso" data-theme="light">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="iso-svg"
        role="img"
        aria-label="Conexión prensable para manguera hidráulica antes de prensar, en medio corte: inserto dentado, casquillo, hexágono, rosca y nariz de 37°. Un tramo de manguera de dos mallas entra hasta topar con el collarín y su marca de inserción queda en la boca del casquillo."
      >
        <Hatches id={id} />
        <g dangerouslySetInnerHTML={{ __html: art.under }} />
        <g ref={backRef} />
        <g dangerouslySetInnerHTML={{ __html: art.back }} />
        <g ref={cutRef} />
        <g dangerouslySetInnerHTML={{ __html: art.cut }} />
      </svg>
    </figure>
  )
}
