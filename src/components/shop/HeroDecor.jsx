import { useEffect, useRef, useState } from 'react'
import Donut from '../common/Donut'
import Cookie from '../common/Cookie'

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

/*
 * Big donut and cookie in the hero.
 * - Mouse: the donut tilts toward the pointer, the cookie moves the other way (depth).
 * - Scroll: the donut drifts down and turns as the page scrolls.
 * - Click the donut: it does a full spin.
 * With "reduce motion" on, nothing follows the pointer or scroll and the idle bob stops.
 */
export default function HeroDecor() {
  const rootRef = useRef(null)
  const donutRef = useRef(null)
  const cookieRef = useRef(null)
  const [spin, setSpin] = useState(0)

  useEffect(() => {
    const section = rootRef.current?.parentElement
    if (!section || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const pointer = { tx: 0, ty: 0, x: 0, y: 0 }
    let scrollY = window.scrollY
    let raf = 0

    const onMove = (e) => {
      const r = section.getBoundingClientRect()
      pointer.tx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1)
      pointer.ty = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1)
    }
    const onLeave = () => {
      pointer.tx = 0
      pointer.ty = 0
    }
    const onScroll = () => {
      scrollY = window.scrollY
    }

    const frame = () => {
      // ease toward the pointer so motion feels soft, not jumpy
      pointer.x += (pointer.tx - pointer.x) * 0.08
      pointer.y += (pointer.ty - pointer.y) * 0.08
      const drift = clamp(scrollY * 0.22, 0, 180)
      const turn = scrollY * 0.12

      if (donutRef.current) {
        donutRef.current.style.transform =
          `translate3d(${pointer.x * 22}px, ${pointer.y * 16 + drift}px, 0) ` +
          `rotateX(${-pointer.y * 16}deg) rotateY(${pointer.x * 22}deg) rotate(${turn}deg)`
      }
      if (cookieRef.current) {
        cookieRef.current.style.transform =
          `translate3d(${-pointer.x * 34}px, ${-pointer.y * 26 - drift * 0.4}px, 0) rotate(${-turn * 0.6}deg)`
      }
      raf = requestAnimationFrame(frame)
    }

    section.addEventListener('pointermove', onMove)
    section.addEventListener('pointerleave', onLeave)
    window.addEventListener('scroll', onScroll, { passive: true })
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      section.removeEventListener('pointermove', onMove)
      section.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  return (
    <div ref={rootRef} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* big donut: outer layer follows the pointer and scroll, middle layer bobs, inner layer spins on click */}
      <div
        ref={donutRef}
        className="pointer-events-auto absolute right-[4%] top-1/2 -mt-36 cursor-pointer will-change-transform md:right-[9%] md:-mt-44"
        style={{ transformStyle: 'preserve-3d' }}
        onClick={() => setSpin((n) => n + 1)}
      >
        <div className="donut-bob">
          <div key={spin} className={spin ? 'donut-spin' : ''}>
            <Donut
              size={320}
              className="h-56 w-56 transition-transform duration-300 hover:scale-105 md:h-80 md:w-80"
              style={{ filter: 'drop-shadow(0 30px 40px rgba(253,162,172,0.35))' }}
            />
          </div>
        </div>
      </div>

      {/* cookie: moves the other way, which gives a sense of depth */}
      <div ref={cookieRef} className="absolute bottom-[3%] right-[2%] will-change-transform md:bottom-[5%] md:right-[4%]">
        <div className="cookie-bob">
          <Cookie size={96} className="h-16 w-16 md:h-24 md:w-24" />
        </div>
      </div>
    </div>
  )
}
