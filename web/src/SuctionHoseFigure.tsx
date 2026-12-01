import { useCallback, useMemo, useRef } from 'react'
import * as k from './iso/iso-kit'
import { Hatches } from './iso/Hatches'
import { makeSection } from './iso/section'
import { useFigureLoop } from './iso/useFigureLoop'

// Mangueras de succión y descarga para hidrocarburos en medio corte (y = 0).
// "textil": tubo, capas textiles con hélice de alambre y cubierta (tipo Parker
// 7216E). "espiral": tubo, refuerzo textil con espiral de acero, trencilla de
// cobre que se aterriza en un borne de la base, y cubierta (tipo Dicsa).
// El extremo izquierdo está escalonado para mostrar las capas; el derecho es
// un corte limpio. El producto fluye por dentro (líneas azules). En la versión
// con cobre, una descarga de estática recorre el cable hasta tierra.
export type SuctionVariant = 'textil' | 'espiral'

const W = 400
const H = 220
const AX = 34
const BASE = { x: -136, y: -38, w: 222, d: 62, r: 8 }
const X1 = 64
const BORE = 16
const SADDLES = [-84, 30]
const PERIOD = 2.6

interface Layer {
  r0: number
  r1: number
  x0: number
  fill: string
}

interface Spec {
  layers: Layer[]
  helix: { r: number; wire: number; pitch: number }
  plies: number[]
  copper?: { r: number; pitch: number }
  rib: number // paso del corrugado de la cubierta
}

const SPECS: Record<SuctionVariant, Spec> = {
  textil: {
    layers: [
      { r0: BORE, r1: 19, x0: -124, fill: 'var(--anatomy-shade-2)' },
      { r0: 19, r1: 23, x0: -116, fill: 'var(--anatomy-shade-3)' },
      { r0: 23, r1: 26, x0: -106, fill: 'var(--anatomy-face)' },
    ],
    helix: { r: 21, wire: 1.1, pitch: 9 },
    plies: [19.9, 22.1],
    rib: 9,
  },
  espiral: {
    layers: [
      { r0: BORE, r1: 19, x0: -124, fill: 'var(--anatomy-shade-2)' },
      { r0: 19, r1: 24, x0: -116, fill: 'var(--anatomy-shade-3)' },
      { r0: 24, r1: 27, x0: -106, fill: 'var(--anatomy-face)' },
    ],
    helix: { r: 21.5, wire: 1.9, pitch: 8 },
    plies: [19.6, 23.4],
    copper: { r: 24.9, pitch: 2.6 },
    rib: 8,
  },
}

const P = k.fitProjection(
  [...k.boxCorners(BASE, -10, 0), ...k.boxCorners({ x: -124, y: -27, w: 188, d: 27, r: 0 }, 0, AX + 27)],
  W,
  H,
  { pad: 12, azimuth: 42 },
)
const X = makeSection(P, AX)

// Borne de tierra de la versión con cobre.
const GROUND = { x: X1 + 10, y: -20 }

function groundRoute(spec: Spec): k.Flat[] {
  const copper = spec.copper!
  return [
    X.at(X.ringPoint(X1 + 0.2, copper.r, Math.PI * 0.32)),
    X.at([X1 + 6, -16, AX + 14]),
    X.at([GROUND.x, GROUND.y, AX - 6]),
    X.at([GROUND.x, GROUND.y, 9]),
  ]
}

function staticArt(variant: SuctionVariant, id: string): string {
  const spec = SPECS[variant]
  const outer = spec.layers[spec.layers.length - 1].r1
  const out: string[] = [X.bench(BASE, -40)]
  const saddles = SADDLES.map((x) => X.saddle(x, outer, 6, `${id}-hatch`))
  for (const s of saddles) out.push(s.back)

  // Borne de tierra con tuerca (solo en la versión con cobre).
  if (spec.copper) {
    out.push(k.solidSvg(k.cylinder(GROUND.x, GROUND.y, 3.4, 0, 3, P, 6, 0.3), { tone: 'mid' }))
    out.push(k.solidSvg(k.cylinder(GROUND.x, GROUND.y, 1.4, 3, 6, P, 16, 0.2), { tone: 'hi' }))
  }

  // Mitades traseras de las capas, de adentro hacia afuera, sin tapa.
  for (const layer of spec.layers) out.push(X.halfRound(layer.x0, X1, layer.r1, { cap: false, fill: layer.fill }))
  // Corrugado de la cubierta, de un extremo de la cubierta al otro.
  const cover = spec.layers[spec.layers.length - 1]
  const rings: string[] = []
  for (let x = cover.x0 + spec.rib; x < X1 - 2; x += spec.rib) rings.push(X.backArc(x, cover.r1, 0, Math.PI * 0.55))
  out.push(X.L(rings.join(''), { tone: variant === 'espiral' ? 'lo' : 'faint' }))
  // Escalón del refuerzo: hélice visible donde la cubierta ya no la tapa.
  const reinf = spec.layers[1]
  const turns: string[] = []
  for (let x = reinf.x0 + spec.helix.pitch / 2; x < cover.x0; x += spec.helix.pitch) turns.push(X.backArc(x, reinf.r1, 0, Math.PI * 0.55))
  out.push(X.L(turns.join(''), { tone: 'mid' }))

  // Extremo derecho: interior del tubo al fondo y la corona de las capas.
  const half = (r: number) => Array.from({ length: 25 }, (_, i) => X.at(X.ringPoint(X1, r, (Math.PI * i) / 24)))
  out.push(`<path d="${k.pathOf(half(BORE), true)}" fill="var(--anatomy-shade-1)" stroke="none"/>`)
  for (const layer of spec.layers) {
    const d = k.pathOf([...half(layer.r1), ...half(layer.r0).reverse()], true)
    out.push(`<path d="${d}" fill="${layer.fill}" stroke="var(--anatomy-mid)" stroke-width="0.5"/>`)
  }
  if (spec.copper) out.push(X.L(k.pathOf(groundRoute(spec)), { tone: 'red' }))

  // Cara de corte.
  const bore = X.cutRect(spec.layers[0].x0, X1, -BORE, BORE)
  out.push(`<path d="${bore}" fill="var(--anatomy-shade-1)" stroke="none"/>`)
  out.push(`<path d="${bore}" fill="var(--anatomy-blue)" fill-opacity="0.14" stroke="none"/>`)
  for (const layer of spec.layers) {
    const d = X.band(layer.x0, X1, layer.r0, layer.r1)
    out.push(`<path d="${d}" fill="${layer.fill}" stroke="none"/>`)
    out.push(X.L(d, { tone: 'hi' }))
  }
  const plies = spec.plies.flatMap((r) => [k.pathOf([X.onCut(reinf.x0, r), X.onCut(X1, r)]), k.pathOf([X.onCut(reinf.x0, -r), X.onCut(X1, -r)])])
  out.push(X.L(plies.join(''), { tone: 'lo' }))
  const wires: string[] = []
  for (let x = reinf.x0 + spec.helix.wire + 1; x < X1 - spec.helix.wire; x += spec.helix.pitch) {
    wires.push(X.cutCircle(x, spec.helix.r, spec.helix.wire))
    if (x + spec.helix.pitch / 2 < X1 - spec.helix.wire) wires.push(X.cutCircle(x + spec.helix.pitch / 2, -spec.helix.r, spec.helix.wire))
  }
  out.push(`<path d="${wires.join('')}" fill="var(--anatomy-hi)" stroke="none"/>`)
  if (spec.copper) {
    const strands: string[] = []
    for (let x = cover.x0 + 1.4; x < X1 - 0.8; x += spec.copper.pitch) {
      strands.push(X.cutCircle(x, spec.copper.r, 0.6, 8), X.cutCircle(x + spec.copper.pitch / 2, -spec.copper.r, 0.6, 8))
    }
    out.push(`<path d="${strands.join('')}" fill="var(--anatomy-red)" stroke="none"/>`)
  }
  for (const s of saddles) out.push(s.cut)
  return out.join('')
}

export function SuctionHoseFigure({ variant }: { variant: SuctionVariant }) {
  const id = `suction-${variant}`
  const spec = SPECS[variant]
  const svgRef = useRef<SVGSVGElement>(null)
  const flowRef = useRef<SVGPathElement>(null)
  const pulseRef = useRef<SVGCircleElement>(null)
  const art = useMemo(() => staticArt(variant, id), [variant, id])
  const route = useMemo(() => (spec.copper ? groundRoute(spec) : []), [spec])
  const flow = useMemo(() => X.flowLines(spec.layers[0].x0, X1, [-9, 0, 9]), [spec])

  const draw = useCallback(
    (time: number) => {
      flowRef.current?.setAttribute('stroke-dashoffset', String(-time * 22))
      const pulse = pulseRef.current
      if (!pulse || route.length < 2) return
      // La descarga sale del extremo y baja por el cable hasta el borne.
      const t = (time % PERIOD) / PERIOD
      const along = Math.min(1, t / 0.55)
      const lengths = route.slice(1).map((p, i) => Math.hypot(p[0] - route[i][0], p[1] - route[i][1]))
      let left = along * lengths.reduce((a, b) => a + b, 0)
      let point = route[route.length - 1]
      for (let i = 0; i < lengths.length; i++) {
        if (left <= lengths[i]) {
          const f = left / lengths[i]
          point = [route[i][0] + (route[i + 1][0] - route[i][0]) * f, route[i][1] + (route[i + 1][1] - route[i][1]) * f]
          break
        }
        left -= lengths[i]
      }
      const fade = t < 0.55 ? 1 : Math.max(0, 1 - (t - 0.55) / 0.15)
      pulse.setAttribute('cx', String(point[0]))
      pulse.setAttribute('cy', String(point[1]))
      pulse.setAttribute('opacity', fade.toFixed(2))
    },
    [route],
  )
  useFigureLoop(svgRef, draw, 0.3)

  const label =
    variant === 'espiral'
      ? 'Manguera para hidrocarburos en medio corte: tubo interior, refuerzo textil con espiral de acero, trencilla de cobre y cubierta. El producto fluye por dentro y la trencilla de cobre descarga la estática a un borne de tierra.'
      : 'Manguera de succión y descarga para hidrocarburos en medio corte: tubo interior, capas textiles con hélice de alambre y cubierta. El producto fluye por dentro.'

  return (
    <figure className="iso" data-theme="light">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="iso-svg" role="img" aria-label={label}>
        <Hatches id={id} />
        <g dangerouslySetInnerHTML={{ __html: art }} />
        <path ref={flowRef} d={flow} fill="none" stroke="var(--anatomy-blue)" strokeWidth={0.9} strokeDasharray="4 7" strokeLinecap="round" />
        {spec.copper && <circle ref={pulseRef} r={1.6} fill="var(--anatomy-red)" opacity={0} />}
      </svg>
    </figure>
  )
}

