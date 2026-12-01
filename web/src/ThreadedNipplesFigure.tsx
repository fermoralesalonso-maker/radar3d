import { useCallback, useMemo, useRef } from 'react'
import * as k from './iso/iso-kit'
import { Hatches } from './iso/Hatches'
import { both, makeSection, type Sign } from './iso/section'
import { ease, lerp, useFigureLoop } from './iso/useFigureLoop'

// Niples de acero roscados NPT en medio corte (y = 0): tres largos (corrido,
// corto y largo) sobre bloques en V. La rosca es cónica (1:16 en diámetro),
// así que la cresta baja hacia cada extremo. Un cople roscado avanza sobre el
// extremo derecho del niple largo mientras gira (las marcas de su superficie
// corren), hasta quedar apretado; luego se desenrosca.
const W = 400
const H = 200
const AX = 22
const BASE = { x: -150, y: -34, w: 234, d: 56, r: 8 }

const PIPE = { r: 13.4, bore: 9.6, depth: 1.1, pitch: 1.8, thread: 13 }
const NIPPLES = [
  { x0: -136, x1: -110 }, // corrido: rosca en todo su largo
  { x0: -96, x1: -56 }, // corto
  { x0: -40, x1: 30 }, // largo
]
const COUPLING = { len: 26, r: 17.6, start: 31, seated: 30 - PIPE.thread }
const PERIOD = 6

const P = k.fitProjection(
  [...k.boxCorners(BASE, -10, 0), ...k.boxCorners({ x: -136, y: -18, w: 214, d: 18, r: 0 }, 0, AX + 18)],
  W,
  H,
  { pad: 12, azimuth: 42 },
)
const X = makeSection(P, AX)

// Rosca macho cónica: la cresta baja 1/32 por unidad hacia el extremo.
function taperedThread(x0: number, x1: number, end: 'left' | 'right', sign: Sign): string {
  const crestAt = (x: number) => PIPE.r - (end === 'left' ? x1 - x : x - x0) / 32
  const top: k.Flat[] = []
  for (let x = x0; x < x1 - 0.01; x += PIPE.pitch) {
    const e = Math.min(x + PIPE.pitch, x1)
    const m = (x + e) / 2
    top.push(X.onCut(x, sign * (crestAt(x) - PIPE.depth)), X.onCut(m, sign * crestAt(m)), X.onCut(e, sign * (crestAt(e) - PIPE.depth)))
  }
  return k.pathOf([X.onCut(x0, sign * PIPE.bore), ...top, X.onCut(x1, sign * PIPE.bore)], true)
}

function nippleCut(x0: number, x1: number): string {
  const len = x1 - x0
  const thread = Math.min(PIPE.thread, len / 2)
  return both((s) => {
    const parts = [taperedThread(x0, x0 + thread, 'left', s), taperedThread(x1 - thread, x1, 'right', s)]
    if (len > thread * 2) parts.push(X.cutRect(x0 + thread, x1 - thread, s * PIPE.bore, s * PIPE.r))
    return parts.join('')
  })
}

function staticArt(id: string): { under: string; cut: string } {
  const under: string[] = [X.bench(BASE, -20)]
  const cut: string[] = []
  for (const n of NIPPLES) {
    const mid = (n.x0 + n.x1) / 2
    const block = X.saddle(mid, PIPE.r - 0.5, 6, `${id}-hatch`)
    under.push(block.back)
    under.push(X.halfRound(n.x0, n.x1, PIPE.r - 0.4))
    // Hilos de la rosca sobre la mitad trasera, a cada extremo.
    const len = n.x1 - n.x0
    const thread = Math.min(PIPE.thread, len / 2)
    const rings: string[] = []
    for (let x = n.x0 + PIPE.pitch; x < n.x0 + thread; x += PIPE.pitch) rings.push(X.backArc(x, PIPE.r - 0.4, 0, Math.PI * 0.5))
    for (let x = n.x1 - thread + PIPE.pitch; x < n.x1; x += PIPE.pitch) rings.push(X.backArc(x, PIPE.r - 0.4, 0, Math.PI * 0.5))
    under.push(X.L(rings.join(''), { tone: 'lo' }))
    const bore = X.cutRect(n.x0, n.x1, -PIPE.bore, PIPE.bore)
    cut.push(`<path d="${bore}" fill="var(--anatomy-shade-1)" stroke="none"/>`)
    cut.push(X.solid(nippleCut(n.x0, n.x1), `${id}-hatch`))
    cut.push(block.cut)
  }
  return { under: under.join(''), cut: cut.join('') }
}

// Cople: mitad trasera con marcas que giran, y su corte con rosca hembra.
function couplingBack(c: number, turn: number): string {
  const out = [X.halfRound(c, c + COUPLING.len, COUPLING.r)]
  const marks: string[] = []
  for (let i = 0; i < 6; i++) {
    const t = (((turn + (i * Math.PI) / 3) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
    if (t > Math.PI * 0.62) continue
    marks.push(k.pathOf([X.at(X.ringPoint(c + 2, COUPLING.r, t)), X.at(X.ringPoint(c + COUPLING.len - 2, COUPLING.r, t))]))
  }
  out.push(X.L(marks.join(''), { tone: 'mid' }))
  return out.join('')
}

function couplingCut(c: number, id: string): string {
  const inner = PIPE.r + 0.2
  const body = both((s) => X.toothedIn(c, c + COUPLING.len, inner - PIPE.depth, inner, COUPLING.r, PIPE.pitch, s))
  return X.solid(body, `${id}-alt`)
}

function poseAt(time: number): { c: number; turn: number } {
  const t = (time % PERIOD) / PERIOD
  const on = ease((t - 0.08) / 0.5) * (1 - ease((t - 0.84) / 0.14))
  const c = lerp(COUPLING.start, COUPLING.seated, on)
  return { c, turn: ((COUPLING.start - c) / PIPE.pitch) * Math.PI * 2 * 0.25 }
}

export function ThreadedNipplesFigure() {
  const id = 'npt'
  const svgRef = useRef<SVGSVGElement>(null)
  const backRef = useRef<SVGGElement>(null)
  const cutRef = useRef<SVGGElement>(null)
  const art = useMemo(() => staticArt(id), [])
  const draw = useCallback((time: number) => {
    const { c, turn } = poseAt(time)
    if (backRef.current) backRef.current.innerHTML = couplingBack(c, turn)
    if (cutRef.current) cutRef.current.innerHTML = couplingCut(c, id)
  }, [])
  useFigureLoop(svgRef, draw, PERIOD * 0.7)

  return (
    <figure className="iso" data-theme="light">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="iso-svg"
        role="img"
        aria-label="Tres niples de acero roscados NPT en medio corte sobre bloques en V: corrido, corto y largo, con rosca cónica en ambos extremos. Un cople se enrosca sobre el extremo del niple largo."
      >
        <Hatches id={id} />
        <g dangerouslySetInnerHTML={{ __html: art.under }} />
        <g ref={backRef} />
        <g dangerouslySetInnerHTML={{ __html: art.cut }} />
        <g ref={cutRef} />
      </svg>
    </figure>
  )
}
