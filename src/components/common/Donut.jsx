import { useId } from 'react'

/** A donut drawn in SVG. The hole is a mask, so the background shows through it. */
export default function Donut({ size = 48, golden = false, className = '', style }) {
  const id = useId()
  const glaze = golden ? '#F7C948' : '#FDA2AC'
  const sprinkles = golden ? '#FFFFFF' : '#FFF9F5'
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} style={style} aria-hidden="true">
      <defs>
        <mask id={id}>
          <rect width="100" height="100" fill="white" />
          <circle cx="50" cy="50" r="13" fill="black" />
        </mask>
      </defs>
      <g mask={`url(#${id})`}>
        <circle cx="50" cy="50" r="46" fill="#E9B57A" />
        <circle cx="50" cy="50" r="38" fill={glaze} />
        <g stroke={sprinkles} strokeWidth="4" strokeLinecap="round">
          <line x1="28" y1="34" x2="34" y2="28" />
          <line x1="62" y1="24" x2="68" y2="30" />
          <line x1="72" y1="56" x2="78" y2="62" />
          <line x1="30" y1="62" x2="26" y2="70" />
          <line x1="50" y1="78" x2="56" y2="84" />
          <line x1="60" y1="40" x2="66" y2="42" />
        </g>
      </g>
    </svg>
  )
}
