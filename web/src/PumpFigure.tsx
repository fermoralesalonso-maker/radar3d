import { useEffect, useMemo, useRef, useState } from 'react'
import * as k from './iso/iso-kit'

// Bomba centrífuga de succión final, vista desarmada: el motor se muestra
// separado del cuerpo para dejar ver el impulsor. Medidas en unidades
// ilustrativas (no son especificaciones de un modelo).
const W = 640
const H = 430
const EXP = 54 // separación del motor sobre la bomba (vista explotada)

const BASE = { x: -130, y: -60, w: 260, d: 120, r: 8 }
const INLET = { x: -96, y: -16, w: 56, d: 32, r: 6 }
const OUTLET = { x: 40, y: -16, w: 56, d: 32, r: 6 }
const IN_FLANGE = { x: -104, y: -24, w: 8, d: 48, r: 3 }
const OUT_FLANGE = { x: 96, y: -24, w: 8, d: 48, r: 3 }
const CASING_R = 58
const CASING_H = 36
const SHROUD_TOP = 40
const VANE_BOTTOM = 40
const VANE_TOP = 52
const VANE_R0 = 16
const VANE_R1 = 44
const VANES = 6
const CURL = 0.9 // curvatura de los álabes (radianes en el extremo)
const FLOW_Z = 58

const P = k.fitProjection(
  [...k.boxCorners(BASE, -10, 0), ...k.boxCorners({ x: -30, y: -30, w: 60, d: 60, r: 0 }, 0, EXP + 122)],
  W,
  H,
  { pad: 26, azimuth: 42 },
)

const at = (point: k.Point3) => k.iso(point, P)
const S = (paths: k.SolidPaths, style: k.SolidStyle = {}) => k.solidSvg(paths, style)
const L = (d: string, style: k.LineStyle = {}) => k.lineSvg(d, style)
const D = (points: k.Point3[], style: { size?: number; tone?: k.Tone } = {}) => k.dotsSvg(points, style)

// Partes que quedan detrás de los álabes.
function beforeVanes() {
  const out: string[] = []
  out.push(`<path class="iso-halo" d="${k.haloOf(BASE, -10, 10, P)}"/>`)
  out.push(S(k.slabOf(BASE, -6, 6, P, 8, 1.6), { tone: 'mid' }))
  for (const [x, y] of k.corners(BASE, 14)) {
    out.push(S(k.cylinder(x, y, 5, -10, 4, P, 24), { tone: 'lo' }))
  }
  out.push(L(k.planOutline(k.insetPlan(BASE, 5), 0, P), { tone: 'lo' }))

  // Cuerpo de la bomba (caracol) y su borde superior.
  out.push(S(k.cylinder(0, 0, CASING_R, 0, CASING_H, P, 72, 0.8), { tone: 'mid' }))
  out.push(L(k.ring(0, 0, CASING_R, CASING_H, P, 72), { tone: 'hi' }))
  out.push(L(k.sideArc(0, 0, CASING_R, 18, P, 72), { tone: 'faint' }))

  // Bridas de succión y descarga.
  out.push(S(k.slabOf(INLET, 8, 22, P, 8, 1.2), { tone: 'mid' }))
  out.push(S(k.slabOf(IN_FLANGE, 4, 30, P, 6, 0.8), { tone: 'hi' }))
  out.push(S(k.slabOf(OUTLET, 8, 22, P, 8, 1.2), { tone: 'mid' }))
  out.push(S(k.slabOf(OUT_FLANGE, 4, 30, P, 6, 0.8), { tone: 'hi' }))
  out.push(D(
    [
      [OUT_FLANGE.x + OUT_FLANGE.w + 0.1, -18, 9],
      [OUT_FLANGE.x + OUT_FLANGE.w + 0.1, 18, 9],
      [OUT_FLANGE.x + OUT_FLANGE.w + 0.1, -18, 29],
      [OUT_FLANGE.x + OUT_FLANGE.w + 0.1, 18, 29],
    ],
    { size: 0.5 },
  ))
  out.push(D(
    [
      [IN_FLANGE.x - 0.1, -18, 9],
      [IN_FLANGE.x - 0.1, 18, 9],
      [IN_FLANGE.x - 0.1, -18, 29],
      [IN_FLANGE.x - 0.1, 18, 29],
    ],
    { size: 0.5 },
  ))

  // Pernos en el borde superior del cuerpo.
  const bolts = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2
    return [Math.cos(a) * (CASING_R - 5), Math.sin(a) * (CASING_R - 5), CASING_H] as k.Point3
  })
  out.push(D(bolts, { size: 0.5, tone: 'mid' }))

  // Disco de sombra (shroud) donde se asienta el impulsor, y el cubo.
  out.push(S(k.cylinder(0, 0, VANE_R1 + 2, CASING_H, SHROUD_TOP - CASING_H, P, 64, 0.6), { tone: 'mid' }))
  out.push(L(k.ring(0, 0, VANE_R0, SHROUD_TOP, P, 48), { tone: 'lo' }))
  return out.join('')
}

// Partes que quedan delante de los álabes: motor, soporte y eje.
function afterVanes() {
  const out: string[] = []
  // Eje visible entre el cubo y el soporte del motor.
  out.push(S(k.cylinder(0, 0, 6, SHROUD_TOP + 8, EXP + 70, P, 32, 0.4), { tone: 'hi', lit: true }))
  // Guías de la vista explotada: líneas discontinuas en cuatro puntos.
  const guides = [
    [VANE_R1 + 2, 0],
    [-(VANE_R1 + 2), 0],
    [0, VANE_R1 + 2],
    [0, -(VANE_R1 + 2)],
  ].map(([x, y]) => k.pathOf([at([x, y, CASING_H]), at([x, y, EXP + 36])]))
  out.push(L(guides.join(''), { tone: 'faint', dotted: true }))

  out.push(S(k.cylinder(0, 0, 44, EXP + 36, 14, P, 72, 0.8), { tone: 'mid' }))
  out.push(L(k.ring(0, 0, 44, EXP + 36, P, 72), { tone: 'lo' }))
  out.push(S(k.cylinder(0, 0, 40, EXP + 50, 64, P, 72, 0.8), { tone: 'mid' }))
  // Aletas del motor.
  const fins = Array.from({ length: 6 }, (_, i) => EXP + 58 + i * 9)
  out.push(L(fins.map((z) => k.sideArc(0, 0, 40, z, P, 72)).join(''), { tone: 'faint' }))
  out.push(S(k.cylinder(0, 0, 36, EXP + 114, 8, P, 72, 0.8), { tone: 'hi' }))
  out.push(D(
    Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2
      return [Math.cos(a) * 28, Math.sin(a) * 28, EXP + 122] as k.Point3
    }),
    { size: 0.5 },
  ))
  return out.join('')
}

// Trazo de un álabe en un ángulo de giro dado.
function vanePath(turn: number, index: number) {
  const steps = 10
  const base = turn + (index / VANES) * Math.PI * 2
  const top: k.Point3[] = []
  const bottom: k.Point3[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const r = VANE_R0 + (VANE_R1 - VANE_R0) * t
    const a = base + CURL * t * t
    top.push([Math.cos(a) * r, Math.sin(a) * r, VANE_TOP])
    bottom.push([Math.cos(a) * r, Math.sin(a) * r, VANE_BOTTOM])
  }
  const outline = [...top.map((p) => at(p)), ...bottom.reverse().map((p) => at(p))]
  return k.pathOf(outline, true)
}

// Línea de flujo sobre el impulsor, del ojo hacia la periferia.
function streamPath(turn: number, offset: number) {
  const points: k.Point3[] = []
  for (let i = 0; i <= 12; i++) {
    const t = i / 12
    const r = 4 + (VANE_R1 + 2 - 4) * t
    const a = turn + offset + CURL * t * t
    points.push([Math.cos(a) * r, Math.sin(a) * r, FLOW_Z])
  }
  return k.pathOf(points.map((p) => at(p)))
}

const RPM_MAX = 1800
const RPM_DEFAULT = 1450
const APPROACH_IN = k.pathOf([at([-150, 0, 28]), at([-100, 0, 28])])
const APPROACH_OUT = k.pathOf([at([100, 0, 28]), at([150, 0, 28])])

export function PumpFigure() {
  const [rpm, setRpm] = useState(RPM_DEFAULT)
  const [reduced, setReduced] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)
  const vaneRefs = useRef<(SVGPathElement | null)[]>([])
  const streamRefs = useRef<(SVGPathElement | null)[]>([])
  const approachRefs = useRef<(SVGPathElement | null)[]>([])
  const turnRef = useRef(0)
  const flowRef = useRef(0)
  const rpmRef = useRef(rpm)
  rpmRef.current = rpm

  const before = useMemo(beforeVanes, [])
  const after = useMemo(afterVanes, [])

  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  // Dibuja el estado actual (álabes, flujo y líneas de flujo).
  const draw = () => {
    vaneRefs.current.forEach((el, i) => el?.setAttribute('d', vanePath(turnRef.current, i)))
    streamRefs.current.forEach((el, i) => {
      if (!el) return
      el.setAttribute('d', streamPath(turnRef.current, (i / streamRefs.current.length) * Math.PI * 2))
      el.style.strokeDashoffset = String(-flowRef.current)
    })
    approachRefs.current.forEach((el) => {
      if (el) el.style.strokeDashoffset = String(-flowRef.current * 0.6)
    })
  }

  useEffect(() => {
    draw()
    // La pantalla de RPM cambia aunque no haya animación (reduced motion).
    if (reduced) return
    let frame = 0
    let last = 0
    let visible = true
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
      },
      { rootMargin: '120px 0px' },
    )
    if (stageRef.current) observer.observe(stageRef.current)
    const tick = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60
      last = now
      if (visible) {
        const turnsPerSecond = rpmRef.current / 60
        turnRef.current = (turnRef.current + turnsPerSecond * Math.PI * 2 * dt) % (Math.PI * 2)
        flowRef.current += turnsPerSecond * 26 * dt
        draw()
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
    // draw es estable: solo depende de las refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced])

  // Con reduced motion, el giro solo cambia al mover el deslizador.
  useEffect(() => {
    if (reduced) draw()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rpm, reduced])

  const period = rpm > 0 ? (60 / rpm).toFixed(2) : '—'

  return (
    <figure className="w-full">
      <div
        ref={stageRef}
        className="iso rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
        data-theme="light"
      >
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="iso-svg"
          role="img"
          aria-label="Bomba centrífuga desarmada. Motor separado sobre el cuerpo; el impulsor gira a la velocidad elegida y el fluido entra por la succión, sube por los álabes y sale por la descarga."
        >
          <g dangerouslySetInnerHTML={{ __html: before }} />
          <g>
            {Array.from({ length: VANES }, (_, i) => (
              <path
                key={`vane-${i}`}
                ref={(el) => {
                  vaneRefs.current[i] = el
                }}
                className="iso-vane"
                fill="var(--anatomy-lit-top)"
                stroke="var(--anatomy-hi)"
                strokeWidth={0.7}
                strokeLinejoin="round"
              />
            ))}
          </g>
          <g>
            {Array.from({ length: 3 }, (_, i) => (
              <path
                key={`stream-${i}`}
                ref={(el) => {
                  streamRefs.current[i] = el
                }}
                className="iso-line"
                data-flow
                strokeDasharray="3 5"
                strokeWidth={1}
                style={{ stroke: 'var(--anatomy-blue)' }}
              />
            ))}
          </g>
          <path d={APPROACH_IN} className="iso-line" data-tone="blue" data-flow strokeDasharray="3 5" strokeWidth={1} ref={(el) => {
            approachRefs.current[0] = el
          }} style={{ stroke: 'var(--anatomy-blue)' }} />
          <path d={APPROACH_OUT} className="iso-line" data-tone="blue" data-flow strokeDasharray="3 5" strokeWidth={1} ref={(el) => {
            approachRefs.current[1] = el
          }} style={{ stroke: 'var(--anatomy-blue)' }} />
          <g dangerouslySetInnerHTML={{ __html: after }} />
        </svg>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>Vista desarmada: el motor está separado para ver el impulsor.</span>
          <span className="font-mono tabular-nums text-slate-700" aria-live="polite">
            {rpm} rpm · {period} s por vuelta
          </span>
        </div>
      </div>
      <label className="mt-4 block">
        <span className="flex items-center justify-between text-sm font-medium text-slate-800">
          Velocidad del impulsor
          <span className="font-mono tabular-nums">{rpm} rpm</span>
        </span>
        <input
          type="range"
          min={0}
          max={RPM_MAX}
          step={10}
          value={rpm}
          onChange={(event) => setRpm(Number(event.target.value))}
          className="mt-2 w-full accent-slate-800"
        />
      </label>
      <p className="mt-2 text-xs text-slate-500">
        Figura ilustrativa. El flujo azul muestra la dirección del fluido; su velocidad sigue al deslizador.
      </p>
    </figure>
  )
}
