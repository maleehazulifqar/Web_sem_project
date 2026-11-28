/** A chocolate chip cookie in SVG. */
export default function Cookie({ size = 120, className = '' }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden="true">
      <circle cx="50" cy="50" r="46" fill="#E8B77A" />
      <circle cx="50" cy="50" r="40" fill="#D9995C" />
      <g fill="#4A2C1D">
        <circle cx="26" cy="30" r="4" />
        <circle cx="54" cy="18" r="3" />
        <circle cx="76" cy="36" r="4.5" />
        <circle cx="66" cy="70" r="3.5" />
        <circle cx="38" cy="78" r="4" />
        <circle cx="16" cy="58" r="3" />
        <circle cx="48" cy="48" r="2.5" />
      </g>
    </svg>
  )
}
