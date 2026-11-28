import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { SHOP_FILTERS } from '../../config/constants'
import PastryCard from './PastryCard'

/** Search + category filters. Owns its own state and hands the result to the grid. */
export default function Menu({ pastries, loading, error, onAddToCart, onCustomize }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase()
    return pastries.filter(
      (p) => (category === 'All' || p.category === category) && p.name.toLowerCase().includes(term),
    )
  }, [pastries, query, category])

  return (
    <div>
      <MenuFilters query={query} onQueryChange={setQuery} category={category} onCategoryChange={setCategory} />

      {loading ? (
        <p className="py-20 text-center font-bold text-espresso/60">Warming up the ovens…</p>
      ) : error ? (
        <p className="rounded-3xl bg-strawberry/30 p-8 text-center font-bold text-crimson">Could not load the menu: {error}</p>
      ) : visible.length === 0 ? (
        <div className="rounded-3xl bg-white p-12 text-center shadow-soft">
          <span className="text-5xl">🔍</span>
          <p className="mt-2 font-bold">No treats found. Try another search!</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((p) => (
            <PastryCard key={p.id} pastry={p} onAddToCart={onAddToCart} onCustomize={onCustomize} />
          ))}
        </div>
      )}
    </div>
  )
}

function MenuFilters({ query, onQueryChange, category, onCategoryChange }) {
  return (
    <>
      <div className="relative mb-4">
        <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-espresso/40" />
        <input
          type="search"
          aria-label="Search the menu"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search cookies, donuts, brownies…"
          className="w-full rounded-full border-2 border-transparent bg-white py-3 pl-12 pr-4 shadow-soft outline-none transition focus:border-strawberry"
        />
      </div>
      <div className="mb-6 flex flex-wrap gap-2">
        {SHOP_FILTERS.map((c) => (
          <button
            key={c}
            onClick={() => onCategoryChange(c)}
            aria-pressed={category === c}
            className={`rounded-full px-4 py-2 text-sm font-bold transition ${
              category === c ? 'bg-lime text-limeink shadow' : 'bg-white text-espresso hover:bg-strawberry/30'
            }`}
          >
            {c}
          </button>
        ))}
      </div>
    </>
  )
}
