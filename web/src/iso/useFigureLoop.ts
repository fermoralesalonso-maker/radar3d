import { useEffect, type RefObject } from 'react'

// Bucle de animación de una figura: corre solo mientras está en pantalla,
// avanza con el tiempo real y, con movimiento reducido, dibuja una pose fija.
export function useFigureLoop(target: RefObject<Element | null>, draw: (time: number) => void, stillTime: number) {
  useEffect(() => {
    draw(stillTime)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    let visible = false
    let clock = stillTime
    let last = 0
    const tick = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60
      last = now
      clock += dt
      draw(clock)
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
    if (target.current) observer.observe(target.current)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [target, draw, stillTime])
}

export const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
