import { Palette, Plus } from 'lucide-react'
import { CUSTOMIZABLE_CATEGORIES } from '../../config/constants'
import { formatPrice, imageFallback } from '../../lib/format'

export default function PastryCard({ pastry, onAddToCart, onCustomize }) {
  const { name, category, price, image, inStock, bestSeller, description } = pastry
  const canCustomize = CUSTOMIZABLE_CATEGORIES.includes(category)

  return (
    <article className="pop-in group flex flex-col overflow-hidden rounded-3xl bg-white shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="relative h-48 overflow-hidden">
        <img
          src={image}
          alt={name}
          onError={(e) => { e.currentTarget.src = imageFallback(category) }}
          className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${inStock ? '' : 'grayscale'}`}
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          {inStock ? (
            <span className="rounded-full bg-lime px-3 py-1 text-xs font-bold text-limeink">In Stock</span>
          ) : (
            <span className="rounded-full bg-gray-300 px-3 py-1 text-xs font-bold text-gray-600">Sold Out</span>
          )}
          {inStock && bestSeller && (
            <span className="rounded-full bg-strawberry px-3 py-1 text-xs font-bold text-crimson">★ Best Seller</span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-5">
        <span className="text-xs font-bold uppercase tracking-wider text-crimson/70">{category}</span>
        <h3 className="font-display text-xl font-bold leading-tight">{name}</h3>
        <p className="line-clamp-2 flex-1 text-sm text-espresso/70">{description}</p>

        <div className="mt-2 flex items-center justify-between">
          <span className="text-xl font-extrabold text-crimson">{formatPrice(price)}</span>
          <div className="flex gap-2">
            {canCustomize && (
              <button
                onClick={() => onCustomize(pastry)}
                title="Customize this"
                aria-label={`Customize ${name}`}
                className="rounded-full bg-strawberry/40 p-2.5 text-crimson transition hover:bg-strawberry"
              >
                <Palette className="h-4 w-4" />
              </button>
            )}
            <button
              onClick={() => onAddToCart(pastry)}
              disabled={!inStock}
              className="flex items-center gap-1 rounded-full bg-crimson px-4 py-2 text-sm font-bold text-white transition hover:scale-105 hover:bg-crimson/90 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500 disabled:hover:scale-100"
            >
              <Plus className="h-4 w-4" /> {inStock ? 'Add' : 'Sold out'}
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}
