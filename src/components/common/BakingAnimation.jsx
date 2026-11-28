/* A cake rising in an oven. Pure SVG and CSS, so nothing extra is downloaded. */
export default function BakingAnimation({ label = 'Baking your order…' }) {
  return (
    <div role="status" className="flex flex-col items-center gap-2 py-2">
      <svg viewBox="0 0 180 150" width="170" height="142" aria-hidden="true">
        {/* steam */}
        <g fill="none" stroke="#FDA2AC" strokeWidth="4" strokeLinecap="round">
          <path className="steam" style={{ animationDelay: '0s' }} d="M70 36 q-8 -10 0 -20 q8 -10 0 -20" />
          <path className="steam" style={{ animationDelay: '0.7s' }} d="M90 36 q-8 -10 0 -20 q8 -10 0 -20" />
          <path className="steam" style={{ animationDelay: '1.4s' }} d="M110 36 q-8 -10 0 -20 q8 -10 0 -20" />
        </g>
        {/* oven body */}
        <rect x="18" y="40" width="144" height="100" rx="18" fill="#CB0E31" />
        <rect x="30" y="54" width="120" height="66" rx="10" fill="#2B1B1D" />
        <rect className="oven-glow" x="34" y="58" width="112" height="58" rx="8" fill="#FF8A3D" opacity="0.35" />
        {/* cake tiers rising */}
        <g className="bake-rise">
          <rect x="62" y="96" width="56" height="16" rx="5" fill="#E9B57A" />
          <rect x="68" y="82" width="44" height="14" rx="5" fill="#FDA2AC" />
          <rect x="76" y="70" width="28" height="12" rx="4" fill="#FFF9F5" />
          <circle cx="90" cy="66" r="4" fill="#CB0E31" />
        </g>
        {/* tray and knobs */}
        <rect x="46" y="112" width="88" height="5" rx="2.5" fill="#BAD62C" />
        <circle cx="46" cy="124" r="4" fill="#FFF9F5" />
        <circle cx="134" cy="124" r="4" fill="#FFF9F5" />
      </svg>
      <p className="text-sm font-bold text-crimson">{label}</p>
    </div>
  )
}
