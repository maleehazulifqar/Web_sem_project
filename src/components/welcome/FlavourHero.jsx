import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { BITS, PRODUCTS } from './bakeArt'

/* Four slides, four colours from the Sugar Cloud palette. Every slide promotes one real feature of the shop. */
const SLIDES = [
  { word: 'Cakes', bg: '#CB0E31', ink: '#FFF9F5', product: 'cake', pw: [504, 128, 380],
    title: 'Custom cakes, your way', text: 'Pick the flavour, size and a message in frosting. Baked to order.',
    b1: ['#FFF9F5', '#CB0E31'], b2: ['#BAD62C', '#232B05'],
    bits: ['strawberry', 'cherry', 'slice', 'gold', 'cookie', 'strawberry', 'cherry'] },
  { word: 'Donuts', bg: '#FDA2AC', ink: '#2B1B1D', product: 'donuts', pw: [504, 128, 380],
    title: 'Warm donuts, every morning', text: 'Small batches, baked fresh daily. Ready for your pickup slot.',
    b1: ['#CB0E31', '#FFFFFF'], b2: ['#BAD62C', '#232B05'],
    bits: ['gold', 'strawberry', 'cookie', 'cherry', 'gold', 'gold', 'strawberry'] },
  { word: 'Cookies', bg: '#BAD62C', ink: '#232B05', product: 'cookies', pw: [504, 128, 380],
    title: 'Build your own box', text: 'Choose 4, 6 or 12 treats and pay only for what you pick.',
    b1: ['#CB0E31', '#FFFFFF'], b2: ['#2B1B1D', '#FFF9F5'],
    bits: ['cookie', 'brownie', 'cookie', 'strawberry', 'cookie', 'cookie', 'brownie'] },
  { word: 'Brownies', bg: '#2B1B1D', ink: '#FFF9F5', product: 'brownies', pw: [504, 128, 380],
    title: 'Watch it bake, live', text: 'Every order gets a tracking code. Follow it from the oven to the counter.',
    b1: ['#FDA2AC', '#2B1B1D'], b2: ['#BAD62C', '#232B05'],
    bits: ['brownie', 'strawberry', 'cherry', 'brownie', 'slice', 'brownie', 'strawberry'] },
]
// Slot template: x, y, width, rotation. The last two slots are the big blurred corner pieces.
const SLOTS = [[383, 178, 104, 0], [960, 232, 118, 0], [295, 478, 129, -8], [1247, 455, 123, 15], [968, 590, 110, 30], [-15, 590, 255, 0], [1282, 40, 200, 20]]
const SHADOWS = [[345, 650, 170, 24], [720, 708, 320, 30], [1318, 638, 160, 22], [1045, 760, 150, 22]]
const LAYERS = ['word', 'shadow', 'bottle', 'fruit', 'corner']
const FACTOR = [0.4, 0.3, 0.15, 0.55, 0.75]
const PT = [0, 0.031, 0.134, 0.206, 0.278, 0.34, 0.412, 0.485, 0.546, 0.583, 0.62, 0.69, 0.79, 0.85, 0.93, 1]
const PC = [0, 0.006, 0.012, 0.023, 0.047, 0.07, 0.105, 0.158, 0.246, 0.55, 0.825, 0.9, 0.94, 0.956, 0.975, 1]
const cover = (t) => {
  if (t >= 1) return 1
  let i = 1
  while (PT[i] < t) i++
  const k = (t - PT[i - 1]) / (PT[i] - PT[i - 1])
  return PC[i - 1] + (PC[i] - PC[i - 1]) * (3 * k * k - 2 * k * k * k)
}
const U = (n) => `calc(var(--u) * ${n})`

export default function FlavourHero() {
  const root = useRef(null)
  const slideEls = useRef([])
  const tabEls = useRef([])
  const ulRef = useRef(null)
  const cur = useRef(0)
  const busy = useRef(false)
  const lastAct = useRef(-1e9)
  const [active, setActive] = useState(0)
  const [fit, setFit] = useState(SLIDES.map(() => ({ F: 445, ls: 0.005 })))
  const reduce = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const bob = useMemo(() => SLIDES.map(() => SLOTS.map(() => ({ d: 3.2 + Math.random() * 1.8, dl: -Math.random() * 4 }))), [])

  const moveUnderline = (i) => {
    const b = tabEls.current[i], ul = ulRef.current
    if (b && ul) { ul.style.width = b.offsetWidth + 'px'; ul.style.transform = `translateX(${b.offsetLeft}px)` }
  }

  // scale: one unit u for the 1440 x 900 frame; word sizes measured with canvas
  useEffect(() => {
    const el = root.current
    const ctx = document.createElement('canvas').getContext('2d')
    const run = () => {
      const w = el.clientWidth, h = el.clientHeight
      const mobile = window.innerWidth <= 820 || window.innerHeight > window.innerWidth
      const u = mobile ? Math.min(w / 640, (h - 200) / 620) : Math.min(w / 1440, h / 900)
      el.style.setProperty('--u', Math.max(u, 0.2) + 'px')
      el.style.setProperty('--fy', mobile ? '8px' : '0px')
      el.classList.toggle('fh-m', mobile)
      ctx.font = '800 100px "Playfair Display"'
      const vis = Math.min(1440, w / Math.max(u, 0.2)) * 0.92
      setFit(SLIDES.map((s) => {
        const m = ctx.measureText(s.word), ink = m.actualBoundingBoxLeft + m.actualBoundingBoxRight
        const lim = mobile ? vis * 0.95 : 1330, tgt = mobile ? vis : 1400
        return ink * 4.45 > lim ? { F: Math.min(445, (tgt / ink) * 100), ls: -0.035 } : { F: 445, ls: 0.005 }
      }))
      moveUnderline(cur.current)
    }
    run()
    const ro = new ResizeObserver(run)
    ro.observe(el)
    document.fonts?.ready.then(run)
    return () => ro.disconnect()
  }, [])

  // opening: the first slide flies in from the right with parallax
  useEffect(() => {
    if (reduce) return
    const W = root.current.clientWidth
    const s = slideEls.current[0]
    s.querySelectorAll('[data-layer]').forEach((l, j) =>
      l.animate([{ transform: `translateX(${FACTOR[j] * W * 1.2}px)` }, { transform: 'translateX(0)' }], { duration: 900, easing: 'cubic-bezier(.22,.8,.3,1)' }))
  }, [reduce])

  const go = (to, dir, user) => {
    if (user) lastAct.current = performance.now()
    if (busy.current || to === cur.current) return
    const A = slideEls.current[cur.current], B = slideEls.current[to]
    cur.current = to
    setActive(to)
    moveUnderline(to)
    const layersOf = (s) => [...s.querySelectorAll('[data-layer]')]
    if (reduce) {
      slideEls.current.forEach((s, i) => { s.style.display = i === to ? 'block' : 'none'; s.style.zIndex = i === to ? 2 : 0 })
      return
    }
    busy.current = true
    const W = 1440 * parseFloat(getComputedStyle(root.current).getPropertyValue('--u'))
    B.style.display = 'block'; B.style.zIndex = 1; A.style.zIndex = 2
    const LA = layersOf(A), LB = layersOf(B), t0 = performance.now()
    const step = (now) => {
      const t = Math.min(1, (now - t0) / 970), c = cover(t)
      A.style.clipPath = dir > 0 ? `inset(0 ${c * 100}% 0 0)` : `inset(0 0 0 ${c * 100}%)`
      LA.forEach((l) => { l.style.transform = `translateX(${-dir * c * 0.14 * W}px)` })
      const q = Math.min(1, Math.max(0, (t - 0.5) / 0.42)), k = 1 - (1 - q) * (1 - q)
      LB.forEach((l, j) => { l.style.transform = `translateX(${dir * (1 - k) * FACTOR[j] * W}px)` })
      if (t < 1) requestAnimationFrame(step)
      else {
        A.style.clipPath = ''; A.style.display = 'none'; A.style.zIndex = 0; B.style.zIndex = 2
        LA.forEach((l) => { l.style.transform = '' }); LB.forEach((l) => { l.style.transform = '' })
        busy.current = false
      }
    }
    requestAnimationFrame(step)
  }
  const next = (u) => go((cur.current + 1) % 4, 1, u)
  const prev = (u) => go((cur.current + 3) % 4, -1, u)

  useEffect(() => {
    const key = (e) => { if (e.key === 'ArrowLeft') prev(true); if (e.key === 'ArrowRight') next(true) }
    let sx = 0, sy = 0
    const down = (e) => { sx = e.clientX; sy = e.clientY }
    const up = (e) => {
      const dx = e.clientX - sx, dy = e.clientY - sy
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) && root.current.contains(e.target)) (dx < 0 ? next : prev)(true)
    }
    const timer = setInterval(() => {
      if (!document.hidden && performance.now() - lastAct.current > 6000) next(false)
    }, 4200)
    root.current.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    window.addEventListener('keydown', key)
    return () => { clearInterval(timer); window.removeEventListener('pointerup', up); window.removeEventListener('keydown', key) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const S = SLIDES[active]
  return (
    <section ref={root} className="fh" style={{ background: S.bg, '--ink': S.ink }} aria-roledescription="carousel" aria-label="Sugar Cloud treats">
      {SLIDES.map((s, i) => {
        const Product = PRODUCTS[s.product]
        return (
          <div key={s.word} ref={(el) => (slideEls.current[i] = el)} className="fh-slide" style={{ background: s.bg, display: i === 0 ? 'block' : 'none', zIndex: i === 0 ? 2 : 0 }} aria-hidden={i !== active}>
            <div className="fh-frame" style={{ left: `calc(50% - ${U(720)})`, top: `calc(50% - ${U(450)} + var(--fy))`, width: U(1440), height: U(900) }}>
              <div data-layer className="fh-layer">
                <div className="fh-word" aria-hidden="true" style={{ fontSize: U(fit[i].F), letterSpacing: `${fit[i].ls}em`, top: U(403.5 - fit[i].F * 0.5) }}>{s.word}</div>
              </div>
              <div data-layer className="fh-layer">
                {SHADOWS.map(([cx, cy, w, h], k) => (
                  <div key={k} className="fh-sh" style={{ left: U(cx - w / 2), top: U(cy - h / 2), width: U(w), height: U(h) }} />
                ))}
              </div>
              <div data-layer className="fh-layer">
                <div style={{ position: 'absolute', left: U(s.pw[0]), top: U(s.pw[1]), width: U(s.pw[2]), height: U(s.pw[2] * 1.5) }}><Product /></div>
              </div>
              {[0, 1].map((g) => (
                <div key={g} data-layer className={`fh-layer ${g ? 'fh-corner' : ''}`}>
                  {SLOTS.map(([x, y, w, r], k) => {
                    if ((k >= 5) !== !!g) return null
                    const Bit = BITS[s.bits[k]]
                    return (
                      <div key={k} className="fh-pc" style={{ left: U(x), top: U(y), width: U(w), height: U(w) }}>
                        <div className="fh-bob" style={{ '--r': `${r}deg`, '--d': `${bob[i][k].d}s`, '--dl': `${bob[i][k].dl}s`, ...(reduce ? { animation: 'none', transform: `rotate(${r}deg)` } : {}) }}><Bit /></div>
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        )
      })}

      <div className="fh-ui">
        <nav className="fh-tabs" aria-label="Treats">
          {SLIDES.map((s, i) => (
            <button key={s.word} ref={(el) => (tabEls.current[i] = el)} aria-current={i === active ? 'true' : undefined}
              onClick={() => go(i, i > cur.current ? 1 : -1, true)}>{s.word}</button>
          ))}
          <div ref={ulRef} className="fh-ul" />
        </nav>
        <button className="fh-ar fh-prev" aria-label="Previous treat" onClick={() => prev(true)}><ArrowLeft /></button>
        <button className="fh-ar fh-next" aria-label="Next treat" onClick={() => next(true)}><ArrowRight /></button>
        <div className="fh-promo" aria-live="polite">
          <h2 key={active}>{S.title}</h2>
          <p key={'p' + active}>{S.text}</p>
          <div>
            <Link to="/login" style={{ background: S.b1[0], color: S.b1[1] }}>Log in</Link>
            <Link to="/login?mode=signup" style={{ background: S.b2[0], color: S.b2[1] }}>Sign up</Link>
          </div>
        </div>
      </div>
    </section>
  )
}
