import { useMemo, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { BOX_SIZES } from '../../config/constants'
import { formatPrice, imageFallback } from '../../lib/format'

export default function BoxBuilder({ pastries, onAddBox }) {
  const [size, setSize] = useState(6)
  const [picks, setPicks] = useState({}) // { [pastryId]: quantity }

  const options = useMemo(() => pastries.filter((p) => p.inStock && p.category !== 'Cakes'), [pastries])
  const filled = Object.values(picks).reduce((sum, n) => sum + n, 0)
  const chosen = options.filter((p) => picks[p.id])
  const price = chosen.reduce((sum, p) => sum + p.price * picks[p.id], 0)
  const full = filled === size

  const change = (id, delta) =>
    setPicks((prev) => {
      const next = (prev[id] || 0) + delta
      if (next < 0 || (delta > 0 && filled >= size)) return prev
      return { ...prev, [id]: next }
    })

  const changeSize = (n) => {
    setSize(n)
    setPicks({})
  }

  const addBox = () => {
    onAddBox({
      id: `box-${Date.now()}`,
      name: `Box of ${size}: ${chosen.map((p) => `${picks[p.id]}× ${p.name}`).join(', ')}`,
      price,
      image: chosen[0].image,
    })
    setPicks({})
  }

  return (
    <section id="box" className="mb-10 scroll-mt-24">
      <div className="mb-5 text-center">
        <p className="text-xs font-extrabold tracking-[0.3em] text-crimson">BOX BUILDER</p>
        <h2 className="font-display text-4xl font-extrabold md:text-5xl">Build your own box</h2>
      </div>
      <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
        <div className="h-fit rounded-3xl bg-espresso p-6 text-cream lg:sticky lg:top-24">
          <p className="text-xs font-bold tracking-widest opacity-60">CHOOSE BOX SIZE</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {BOX_SIZES.map((n) => (
              <button
                key={n}
                onClick={() => changeSize(n)}
                className={`rounded-2xl py-3 text-center font-extrabold transition ${
                  size === n ? 'bg-strawberry text-crimson' : 'bg-white/10 hover:bg-white/20'
                }`}
              >
                <span className="block text-2xl">{n}</span>
                <span className="text-[10px] opacity-70">treats</span>
              </button>
            ))}
          </div>
          <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-lime transition-all" style={{ width: `${(filled / size) * 100}%` }} />
          </div>
          <p className="mt-2 text-sm font-bold">{filled}/{size} picked</p>
          <ul className="mt-3 min-h-16 space-y-1 text-sm opacity-90">
            {chosen.map((p) => <li key={p.id}>{picks[p.id]} × {p.name}</li>)}
            {chosen.length === 0 && <li className="opacity-50">Nothing yet. Pick your treats →</li>}
          </ul>
          <div className="mt-4 flex justify-between text-lg font-extrabold">
            <span>Total</span>
            <span className="text-strawberry">{formatPrice(price)}</span>
          </div>
          <button
            onClick={addBox}
            disabled={!full}
            className="mt-4 w-full rounded-full bg-lime py-3 font-bold text-limeink transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:bg-white/20 disabled:text-white/50 disabled:hover:scale-100"
          >
            {full ? 'Add box to cart' : `Pick ${size - filled} more`}
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {options.map((p) => (
            <div key={p.id} className={`rounded-3xl bg-white p-3 shadow-soft transition ${picks[p.id] ? 'ring-2 ring-crimson' : ''}`}>
              <img
                src={p.image}
                alt={p.name}
                onError={(e) => { e.currentTarget.src = imageFallback(p.category) }}
                className="h-32 w-full rounded-2xl object-cover"
              />
              <p className="mt-2 font-bold leading-tight">{p.name}</p>
              <p className="text-xs text-espresso/60">{p.category} · {formatPrice(p.price)}</p>
              <div className="mt-2 flex items-center justify-between rounded-full bg-cream p-1">
                <button aria-label={`Remove one ${p.name}`} onClick={() => change(p.id, -1)} className="rounded-full bg-white p-1.5 shadow transition hover:bg-strawberry/40">
                  <Minus className="h-4 w-4" />
                </button>
                <span className="font-extrabold">{picks[p.id] || 0}</span>
                <button aria-label={`Add one ${p.name}`} onClick={() => change(p.id, 1)} className="rounded-full bg-crimson p-1.5 text-white shadow transition hover:scale-110">
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
