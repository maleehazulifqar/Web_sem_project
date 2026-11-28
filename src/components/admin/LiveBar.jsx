import { BellRing, Volume2 } from 'lucide-react'
import LiveDot from '../common/LiveDot'

/** Live connection status, plus the one-time "turn on sound" control browsers require. */
export default function LiveBar({ state, soundOn, onEnableSound }) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white p-4 shadow-soft">
      <LiveDot state={state} />
      {soundOn ? (
        <span className="flex items-center gap-2 text-sm font-bold text-limeink">
          <Volume2 className="h-4 w-4" /> Sound and alerts on
        </span>
      ) : (
        <button
          onClick={onEnableSound}
          className="flex items-center gap-2 rounded-full bg-crimson px-5 py-2.5 text-sm font-bold text-white transition hover:scale-105"
        >
          <BellRing className="h-4 w-4" /> Turn on sound for new orders
        </button>
      )}
    </div>
  )
}
