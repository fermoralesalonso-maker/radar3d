import { useCallback, useMemo, useRef } from 'react'
import * as k from './iso/iso-kit'
import { Hatches } from './iso/Hatches'
import { both, makeSection } from './iso/section'
import { ease, lerp, useFigureLoop } from './iso/useFigureLoop'

// Niple combinado (espiga × rosca NPT) en medio corte (y = 0). El niple está
// fijo en su soporte: espiga dentada, hexágono y rosca macho. Un tramo de
// manguera para hidrocarburos, en un carro que corre sobre un riel, entra en la
// espiga hasta topar con el hexágono; luego la abrazadera de dos tornillos
// aprieta y sus bordes se hunden en la cubierta. Después afloja y sale.
const W = 400
const H = 220
const AX = 36
const BASE = { x: -150, y: -40, w: 200, d: 64, r: 8 }

const NIPPLE = { shank0: -62, hex0: -14, hex1: -2, thread1: 24, bore: 10.5, rBase: 12.6, rTip: 14, rHex: 18, rThread: 13.2 }
const HOSE = { len: 78, bore: 13, tube: 15.5, plies: 18.5, cover: 21, helix: 17, pitch: 7 }
const CLAMP = { offset: 22, half: 4, loose: 21.8, tight: 20.5, band: 2.4 }
const TRAVEL = 58
const RAIL = { x0: -146, x1: -20, y0: -16, y1: -12, h: 3 }
const PERIOD = 6

const P = k.fitProjection(
  [...k.boxCorners(BASE, -10, 0), ...k.boxCorners({ x: -144, y: -24, w: 168, d: 24, r: 0 }, 0, AX + 34)],
  W,
  H,
  { pad: 12, azimuth: 42 },
)
const X = makeSection(P, AX)

function under(id: string): string {
  const out = [X.bench(BASE, -70)]
  out.push(k.solidSvg(X.box(RAIL.x0, RAIL.x1, RAIL.y0, RAIL.y1, 0, RAIL.h), { tone: 'mid' }))
  out.push(k.dotsSvg([RAIL.x0 + 6, (RAIL.x0 + RAIL.x1) / 2, RAIL.x1 - 6].map((x) => X.at([x, (RAIL.y0 + RAIL.y1) / 2, RAIL.h])), { size: 0.4 }))
  out.push(X.saddle(12, NIPPLE.rThread, 5, `${id}-hatch`).back)
  // Espiga desnuda (se ve cuando la manguera no está puesta).
  out.push(X.halfRound(NIPPLE.shank0, NIPPLE.hex0, NIPPLE.rTip, { cap: false }))
  const teeth: string[] = []
  for (let x = NIPPLE.shank0 + 6; x < NIPPLE.hex0; x += 6) teeth.push(X.backArc(x - 0.6, NIPPLE.rTip, 0, Math.PI * 0.5))
  out.push(X.L(teeth.join(''), { tone: 'lo' }))
  return out.join('')
}

const nippleBack = () =>
  X.halfRound(NIPPLE.hex0, NIPPLE.hex1, NIPPLE.rHex) +
  X.L(X.backArc(NIPPLE.hex0 + 4, NIPPLE.rHex, 0, Math.PI * 0.5) + X.backArc(NIPPLE.hex1 - 4, NIPPLE.rHex, 0, Math.PI * 0.5), { tone: 'faint' }) +
  X.halfRound(NIPPLE.hex1, NIPPLE.thread1, NIPPLE.rThread + 0.6)

function nippleCut(id: string): string {
  const out: string[] = []
  const bore = X.cutRect(NIPPLE.shank0, NIPPLE.thread1, -NIPPLE.bore, NIPPLE.bore)
  out.push(`<path d="${bore}" fill="var(--anatomy-shade-1)" stroke="none"/>`)
  out.push(`<path d="${bore}" fill="var(--anatomy-blue)" fill-opacity="0.12" stroke="none"/>`)
  const body = both((s) =>
    [
      X.toothedOut(NIPPLE.shank0, NIPPLE.hex0, NIPPLE.bore, NIPPLE.rBase, NIPPLE.rTip, 6, s),
      X.cutRect(NIPPLE.hex0, NIPPLE.hex1, s * NIPPLE.bore, s * NIPPLE.rHex),
      X.toothedOut(NIPPLE.hex1, NIPPLE.thread1, NIPPLE.bore, NIPPLE.rThread - 0.6, NIPPLE.rThread + 0.6, 2, s),
    ].join(''),
  )
  out.push(X.solid(body, `${id}-hatch`))
  out.push(X.L(both((s) => k.pathOf([X.onCut(NIPPLE.shank0, s * NIPPLE.bore), X.onCut(NIPPLE.thread1, s * NIPPLE.bore)])), { tone: 'lit' }))
  out.push(X.saddle(12, NIPPLE.rThread, 5, `${id}-hatch`).cut)
  return out.join('')
}

// --- Manguera, carro y abrazadera -------------------------------------------

function carriage(end: number, id: string): { back: string; cut: string } {
  const cx = end - HOSE.len + 18
  const back =
    k.solidSvg(X.box(cx - 10, cx + 10, -18, 0, RAIL.h, RAIL.h + 4), { tone: 'mid' }) +
    k.solidSvg(X.box(cx - 5, cx + 5, -9, 0, RAIL.h + 4, AX - HOSE.cover), { tone: 'lo' })
  const cut = X.solid(X.cutRect(cx - 10, cx + 10, -AX + RAIL.h, -AX + RAIL.h + 4) + X.cutRect(cx - 5, cx + 5, -AX + RAIL.h + 4, -HOSE.cover), `${id}-hatch`)
  return { back, cut }
}

function hoseBack(end: number): string {
  const start = end - HOSE.len
  const out = [X.halfRound(start, end, HOSE.cover, { cap: false })]
  const rings: string[] = []
  for (let x = start + HOSE.pitch; x < end - 2; x += HOSE.pitch) rings.push(X.backArc(x, HOSE.cover, 0, Math.PI * 0.55))
  out.push(X.L(rings.join(''), { tone: 'faint' }))
  // Corona del extremo que entra al niple.
  const half = (r: number) => Array.from({ length: 25 }, (_, i) => X.at(X.ringPoint(end, r, (Math.PI * i) / 24)))
  out.push(`<path d="${k.pathOf([...half(HOSE.cover), ...half(HOSE.bore).reverse()], true)}" fill="var(--anatomy-shade-2)" stroke="var(--anatomy-mid)" stroke-width="0.5"/>`)
  return out.join('')
}

function hoseCut(end: number): string {
  const start = end - HOSE.len
  const out: string[] = []
  const bore = X.cutRect(start, end, -HOSE.bore, HOSE.bore)
  out.push(`<path d="${bore}" fill="var(--anatomy-shade-1)" stroke="none"/>`)
  out.push(`<path d="${bore}" fill="var(--anatomy-blue)" fill-opacity="0.12" stroke="none"/>`)
  const layers: Array<[number, number, string]> = [
    [HOSE.bore, HOSE.tube, 'var(--anatomy-shade-2)'],
    [HOSE.tube, HOSE.plies, 'var(--anatomy-shade-3)'],
    [HOSE.plies, HOSE.cover, 'var(--anatomy-face)'],
  ]
  for (const [r0, r1, fill] of layers) {
    const d = X.band(start, end, r0, r1)
    out.push(`<path d="${d}" fill="${fill}" stroke="none"/>`, X.L(d, { tone: 'hi' }))
  }
  const wires: string[] = []
  for (let x = start + 2; x < end - 1; x += HOSE.pitch) wires.push(X.cutCircle(x, HOSE.helix, 1), X.cutCircle(x + HOSE.pitch / 2, -HOSE.helix, 1))
  out.push(`<path d="${wires.join('')}" fill="var(--anatomy-hi)" stroke="none"/>`)
  return out.join('')
}

function clamp(end: number, squeeze: number, id: string): { back: string; front: string } {
  const c = end - CLAMP.offset
  const rIn = lerp(CLAMP.loose, CLAMP.tight, squeeze)
  const rOut = rIn + CLAMP.band
  const back = X.halfRound(c - CLAMP.half, c + CLAMP.half, rOut)
  const lugTop = AX + rOut + 7
  const front =
    X.solid(X.band(c - CLAMP.half, c + CLAMP.half, rIn, rOut), `${id}-alt`) +
    k.solidSvg(X.box(c - CLAMP.half, c + CLAMP.half, -7, 7, AX + rOut - 0.5, lugTop), { tone: 'mid' }) +
    k.solidSvg(k.cylinder(c, 0, 2.2, lugTop, 2.2, P, 6, 0.2), { tone: 'hi' }) +
    k.dotsSvg([X.at([c, 0, lugTop + 2.2])], { size: 0.45, tone: 'hi' })
  return { back, front }
}

function poseAt(time: number): { end: number; squeeze: number } {
  const t = (time % PERIOD) / PERIOD
  const on = ease((t - 0.1) / 0.3) * (1 - ease((t - 0.84) / 0.14))
  const squeeze = ease((t - 0.45) / 0.12) * (1 - ease((t - 0.76) / 0.08))
  return { end: lerp(NIPPLE.hex0 - TRAVEL, NIPPLE.hex0, on), squeeze }
}

export function KingNippleFigure() {
  const id = 'king'
  const svgRef = useRef<SVGSVGElement>(null)
  const backRef = useRef<SVGGElement>(null)
  const clampBackRef = useRef<SVGGElement>(null)
  const cutRef = useRef<SVGGElement>(null)
  const frontRef = useRef<SVGGElement>(null)
  const art = useMemo(() => ({ under: under(id), back: nippleBack(), cut: nippleCut(id) }), [])
  const draw = useCallback((time: number) => {
    const { end, squeeze } = poseAt(time)
    const cart = carriage(end, id)
    const band = clamp(end, squeeze, id)
    if (backRef.current) backRef.current.innerHTML = cart.back + hoseBack(end)
    if (clampBackRef.current) clampBackRef.current.innerHTML = band.back
    if (cutRef.current) cutRef.current.innerHTML = hoseCut(end) + cart.cut
    if (frontRef.current) frontRef.current.innerHTML = band.front
  }, [])
  useFigureLoop(svgRef, draw, PERIOD * 0.65)

  return (
    <figure className="iso" data-theme="light">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="iso-svg"
        role="img"
        aria-label="Niple combinado en medio corte: espiga dentada, hexágono y rosca macho NPT. Un tramo de manguera para hidrocarburos entra en la espiga hasta el hexágono y una abrazadera de dos tornillos la aprieta."
      >
        <Hatches id={id} />
        <g dangerouslySetInnerHTML={{ __html: art.under }} />
        <g ref={backRef} />
        <g dangerouslySetInnerHTML={{ __html: art.back }} />
        <g ref={clampBackRef} />
        <g ref={cutRef} />
        <g dangerouslySetInnerHTML={{ __html: art.cut }} />
        <g ref={frontRef} />
      </svg>
    </figure>
  )
}
