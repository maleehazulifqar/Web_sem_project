import { useEffect, useRef, useState } from 'react'
import { POSES, gazePose } from '../../lib/gaze'

const RETURN_MS = 1200 // after the pointer leaves, the character looks back to the center

/*
 * Shows the character in the pose that matches where the pointer is.
 * Two images stack and crossfade, so each change is smooth. The card also tilts slightly.
 * With reduce-motion on, the card stays still but the character still looks where the pointer is.
 */
export default function CharacterTracker() {
  const ref = useRef(null)
  const [pose, setPose] = useState('center')
  const [tilt, setTilt] = useState({ x: 0, y: 0 })
  const reduceRef = useRef(false)
  const returnTimer = useRef(null)

  useEffect(() => {
    reduceRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    return () => clearTimeout(returnTimer.current)
  }, [])

  const onMove = (e) => {
    const r = ref.current.getBoundingClientRect()
    const dx = ((e.clientX - (r.left + r.width / 2)) / (r.width / 2))
    const dy = ((e.clientY - (r.top + r.height / 2)) / (r.height / 2))
    const clampedX = Math.max(-1, Math.min(1, dx))
    const clampedY = Math.max(-1, Math.min(1, dy))
    setPose(gazePose(clampedX, clampedY))
    if (!reduceRef.current) setTilt({ x: -clampedY * 6, y: clampedX * 8 })
    clearTimeout(returnTimer.current)
  }

  const onLeave = () => {
    setTilt({ x: 0, y: 0 })
    clearTimeout(returnTimer.current)
    returnTimer.current = setTimeout(() => setPose('center'), RETURN_MS)
  }

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="relative mx-auto aspect-[4/5] w-full max-w-sm select-none rounded-[2rem] bg-white shadow-soft transition-transform duration-300 ease-out"
      style={{ transform: `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)` }}
      role="img"
      aria-label="Sugar Cloud mascot. She looks wherever your pointer moves."
    >
      {POSES.map((name) => (
        <img
          key={name}
          src={`/characters/girl-${name}.webp`}
          alt=""
          draggable={false}
          className={`absolute inset-0 h-full w-full rounded-[2rem] object-contain transition-opacity duration-200 ${
            pose === name ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}
    </div>
  )
}
