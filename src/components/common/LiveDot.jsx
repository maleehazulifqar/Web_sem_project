/** Small indicator that the page is receiving live updates. */
export default function LiveDot({ state }) {
  const map = {
    live: ['bg-lime', 'Live'],
    connecting: ['bg-strawberry', 'Connecting…'],
    offline: ['bg-crimson', 'Offline, reconnecting…'],
  }
  const [color, label] = map[state] ?? map.connecting
  return (
    <span className="inline-flex items-center gap-2 text-xs font-bold text-espresso/70">
      <span className={`h-2.5 w-2.5 rounded-full ${color} ${state === 'live' ? 'animate-pulse' : ''}`} />
      {label}
    </span>
  )
}
