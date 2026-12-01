import * as k from './iso-kit'

// Herramientas para figuras en medio corte sobre un eje paralelo a x.
// El plano de corte es y = 0 y se retira la mitad que mira al observador
// (y > 0). Las piezas redondas se dibujan como medias piezas (y ≤ 0) y su
// cara de corte se dibuja en el plano, en coordenadas (x, radio con signo).

export type Sign = 1 | -1

export function hull(points: k.Flat[]): k.Flat[] {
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

export const both = (fn: (sign: Sign) => string) => fn(1) + fn(-1)

export function makeSection(P: k.Projection, axisZ: number) {
  const at = (point: k.Point3) => k.iso(point, P)
  const L = (d: string, style: k.LineStyle = {}) => k.lineSvg(d, style)
  const ringPoint = (x: number, r: number, t: number): k.Point3 => [x, -r * Math.sin(t), axisZ + r * Math.cos(t)]

  // Media pieza redonda de x0 a x1 (lado y ≤ 0), con tapa visible en +x.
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
    const out = [
      `<path d="${outline}" fill="${fill}" stroke="none"/>`,
      `<path d="${shade}" fill="var(--anatomy-shade-3)" fill-opacity="0.7" stroke="none"/>`,
    ]
    if (cap) {
      out.push(`<path d="${k.pathOf(b, true)}" fill="var(--anatomy-shade-2)" stroke="none"/>`)
      out.push(L(k.pathOf(b, true), { tone: 'mid' }))
    }
    out.push(L(outline, { tone: 'hi' }))
    return out.join('')
  }

  // Arco visible de un anillo sobre la mitad trasera.
  const backArc = (x: number, r: number, from = 0, to = Math.PI * 0.55) =>
    k.pathOf(Array.from({ length: 10 }, (_, i) => at(ringPoint(x, r, from + ((to - from) * i) / 9))))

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

  const onCut = (x: number, r: number) => at([x, 0, axisZ + r])
  const cutRect = (x0: number, x1: number, r0: number, r1: number) =>
    k.pathOf([onCut(x0, r0), onCut(x1, r0), onCut(x1, r1), onCut(x0, r1)], true)
  const band = (x0: number, x1: number, r0: number, r1: number) => cutRect(x0, x1, r0, r1) + cutRect(x0, x1, -r1, -r0)
  const cutCircle = (x: number, r: number, radius: number, steps = 14) =>
    k.pathOf(
      Array.from({ length: steps }, (_, i) => {
        const t = (i / steps) * Math.PI * 2
        return onCut(x + Math.cos(t) * radius, r + Math.sin(t) * radius)
      }),
      true,
    )

  // Pared con dientes en su cara exterior (espigas y roscas macho).
  function toothedOut(x0: number, x1: number, rIn: number, rBase: number, rTip: number, pitch: number, sign: Sign) {
    const top: k.Flat[] = []
    for (let x = x0; x < x1 - 0.01; x += pitch) {
      const end = Math.min(x + pitch, x1)
      top.push(onCut(x, sign * rBase), onCut(end - 0.6, sign * rTip), onCut(end, sign * rBase))
    }
    return k.pathOf([onCut(x0, sign * rIn), ...top, onCut(x1, sign * rIn)], true)
  }

  // Pared con dientes en su cara interior (roscas hembra, casquillos).
  function toothedIn(x0: number, x1: number, rTip: number, rBase: number, rOut: number, pitch: number, sign: Sign) {
    const bottom: k.Flat[] = []
    for (let x = x0; x < x1 - 0.01; x += pitch) {
      const end = Math.min(x + pitch, x1)
      bottom.push(onCut(x, sign * rBase), onCut(x + pitch / 2, sign * rTip), onCut(end, sign * rBase))
    }
    return k.pathOf([onCut(x0, sign * rOut), ...bottom, onCut(x1, sign * rOut)], true)
  }

  // Material cortado: papel, rayado y contorno.
  const solid = (d: string, hatch: string) =>
    `<path d="${d}" fill="var(--anatomy-face)" stroke="none"/><path d="${d}" fill="url(#${hatch})" stroke="none"/>` + L(d, { tone: 'hi' })

  // Palanca de leva (prisma con grosor en y) que gira alrededor de su eje.
  // Perfil en coordenadas locales: u a lo largo de la palanca (hacia -x
  // cuando está cerrada), w hacia afuera del eje. La leva queda en u ≈ 2–7.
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

  function lever(pivotX: number, pivotR: number, sign: Sign, angle: number, scale = 1): string {
    const c = Math.cos(angle)
    const s = Math.sin(angle)
    const world = (u: number, w: number, y: number): k.Point3 => {
      const ur = (u * c - w * s) * scale
      const wr = (u * s + w * c) * scale
      return [pivotX - ur, y, axisZ + sign * (pivotR + wr)]
    }
    const half = 3.5 * scale
    const back = LEVER.map(([u, w]) => world(u, w, -half))
    const front = LEVER.map(([u, w]) => world(u, w, half))
    const quads = LEVER.map((_, i) => {
      const j = (i + 1) % LEVER.length
      const pts = [back[i], back[j], front[j], front[i]]
      const mid: k.Point3 = [(pts[0][0] + pts[1][0]) / 2, 0, (pts[0][2] + pts[1][2]) / 2]
      return { d: k.pathOf(pts.map(at), true), depth: k.depthOf(mid, P) }
    }).sort((a, b) => a.depth - b.depth)
    const out = [`<path d="${k.pathOf(back.map(at), true)}" fill="var(--anatomy-shade-2)" stroke="var(--anatomy-hi)" stroke-width="0.5"/>`]
    for (const q of quads) out.push(`<path d="${q.d}" fill="var(--anatomy-shade-1)" stroke="var(--anatomy-hi)" stroke-width="0.5" stroke-linejoin="round"/>`)
    out.push(`<path d="${k.pathOf(front.map(at), true)}" fill="var(--anatomy-face)" stroke="var(--anatomy-lit)" stroke-width="0.7" stroke-linejoin="round"/>`)
    const ring = at(world(31, 2, half + 0.1))
    out.push(`<circle cx="${ring[0]}" cy="${ring[1]}" r="${1.1 * scale}" fill="var(--anatomy-paper)" stroke="var(--anatomy-hi)" stroke-width="0.5"/>`)
    return out.join('')
  }

  // Banco: base con halo, patas, ranura, tornillos y placa de identificación.
  function bench(plan: k.Plan, plateX = plan.x + plan.w / 2 - 22): string {
    const S = (paths: k.SolidPaths, style: k.SolidStyle = {}) => k.solidSvg(paths, style)
    const out: string[] = []
    out.push(`<path class="iso-halo" d="${k.haloOf(plan, -10, 10, P)}"/>`)
    for (const [x, y] of k.corners(plan, 14)) out.push(S(k.cylinder(x, y, 5, -10, 4, P, 24), { tone: 'lo' }))
    out.push(S(k.slabOf(plan, -6, 6, P, 8, 1.6), { tone: 'lo' }))
    out.push(L(k.planOutline(k.insetPlan(plan, 5), 0, P), { tone: 'faint' }))
    for (const [x, y] of k.corners(plan, 10)) {
      out.push(L(k.ring(x, y, 2.2, 0, P, 16), { tone: 'lo' }))
      out.push(k.dotsSvg([at([x, y, 0])], { size: 0.5 }))
    }
    const plate = { x: plateX, y: plan.y + plan.d - 15, w: 44, d: 9, r: 1 }
    out.push(S(k.slabOf(plate, 0, 0.6, P, 3), { tone: 'mid', crease: 'none' }))
    for (const dy of [2.4, 4.6, 6.8]) {
      out.push(L(k.lineOnTop([plate.x + 4, plate.y + dy], [plate.x + plate.w - (dy > 6 ? 16 : 4), plate.y + dy], 0.7, P), { tone: 'lo', free: 'end' }))
    }
    return out.join('')
  }

  // Silleta en V bajo una pieza redonda: mitad trasera y su cara de corte.
  function saddle(x: number, rUnder: number, half = 6, hatch = ''): { back: string; cut: string } {
    const top = axisZ - rUnder
    const back = k.solidSvg(box(x - half, x + half, -12, 0, 0, top), { tone: 'lo' })
    const cut = hatch ? solid(cutRect(x - half, x + half, -axisZ, -rUnder), hatch) : ''
    return { back, cut }
  }

  // Líneas de flujo punteadas a lo largo del eje, en el plano de corte.
  const flowLines = (x0: number, x1: number, radii: number[]) =>
    radii.map((r) => k.pathOf([onCut(x0, r), onCut(x1, r)])).join('')

  return { at, L, ringPoint, halfRound, backArc, box, onCut, cutRect, band, cutCircle, toothedOut, toothedIn, solid, lever, bench, saddle, flowLines }
}
