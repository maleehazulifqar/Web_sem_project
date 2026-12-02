import { useEffect, useRef } from 'react'

/*
 * Eight poses placed around a circle. The girl looks toward the cursor anywhere on the page.
 * Neighbouring poses cross-fade by angle, so the gaze rolls smoothly instead of jumping.
 * Close to her, the cursor shows the centre pose (looking straight ahead).
 */
const POSES = [
  { name: 'right', angle: 0 },
  { name: 'down', angle: 90 },
  { name: 'down-left', angle: 135 },
  { name: 'left', angle: 180 },
  { name: 'up-left', angle: 225 },
  { name: 'up', angle: 270 },
  { name: 'up-right', angle: 315 },
]
const EASE = 0.12 // how quickly the gaze follows the cursor (0..1, higher is faster)

export default function CharacterTracker() {
  const rootRef = useRef(null)
  const centerRef = useRef(null)
  const poseRefs = useRef({})

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const target = { x: 0, y: 0, active: false }
    const current = { x: 0, y: 0 }
    let raf = 0

    const onMove = (e) => {
      const r = root.getBoundingClientRect()
      target.x = e.clientX - (r.left + r.width / 2)
      target.y = e.clientY - (r.top + r.height / 2)
      target.active = true
    }
    const onLeave = () => {
      target.active = false
    }

    const frame = () => {
      // ease toward the cursor; when the cursor leaves the page the gaze returns to the centre
      const tx = target.active ? target.x : 0
      const ty = target.active ? target.y : 0
      current.x += (tx - current.x) * EASE
      current.y += (ty - current.y) * EASE

      const dist = Math.hypot(current.x, current.y)
      const radius = Math.max(root.clientWidth * 0.45, 120) // inside this, she looks straight ahead
      const centre = Math.min(1, Math.max(0, 1 - dist / radius))
      const angle = ((Math.atan2(current.y, current.x) * 180) / Math.PI + 360) % 360

      // find the two poses around this angle and share the weight between them
      const weights = Object.fromEntries(POSES.map((p) => [p.name, 0]))
      for (let i = 0; i < POSES.length; i++) {
        const a = POSES[i]
        const b = POSES[(i + 1) % POSES.length]
        const span = (b.angle - a.angle + 360) % 360
        const offset = (angle - a.angle + 360) % 360
        if (offset <= span) {
          const t = span === 0 ? 0 : offset / span
          weights[a.name] = (1 - t) * (1 - centre)
          weights[b.name] = t * (1 - centre)
          break
        }
      }

      if (centerRef.current) centerRef.current.style.opacity = String(centre)
      for (const p of POSES) {
        const el = poseRefs.current[p.name]
        if (el) el.style.opacity = String(weights[p.name])
      }
      raf = requestAnimationFrame(frame)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    window.addEventListener('blur', onLeave)
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('blur', onLeave)
    }
  }, [])

  const layer = 'absolute inset-0 h-full w-full object-contain'
  return (
    <div ref={rootRef} className="relative mx-auto aspect-[4/5] w-full max-w-sm select-none" role="img" aria-label="Sugar Cloud mascot. She looks wherever your cursor moves.">
      <img ref={centerRef} src="/characters/girl-center.webp" alt="" draggable={false} className={layer} style={{ opacity: 1 }} />
      {POSES.map((p) => (
        <img
          key={p.name}
          ref={(el) => { poseRefs.current[p.name] = el }}
          src={`/characters/girl-${p.name}.webp`}
          alt=""
          draggable={false}
          className={layer}
          style={{ opacity: 0 }}
        />
      ))}
    </div>
  )
}
