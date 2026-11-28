import Reveal from '../common/Reveal'
import { formatPrice, imageFallback } from '../../lib/format'

const BACKGROUNDS = ['bg-strawberry text-espresso', 'bg-[#F6E3D3] text-espresso', 'bg-lime text-limeink', 'bg-white text-espresso']

export default function Favourites({ pastries, onAdd }) {
  if (pastries.length === 0) return null
  return (
    <section className="mb-12 space-y-6">
      <p className="text-center text-xs font-extrabold tracking-[0.3em] text-crimson">FAVOURITES · ONE SCROLL EACH</p>
      {pastries.map((p, i) => (
        <Reveal
          key={p.id}
          className={`grid items-center gap-6 overflow-hidden rounded-[2.5rem] p-8 md:grid-cols-2 md:p-14 ${BACKGROUNDS[i % BACKGROUNDS.length]}`}
        >
          <div className={i % 2 ? 'md:order-2' : ''}>
            <span className="font-display text-xl font-bold">
              {String(i + 1).padStart(2, '0')}
              <span className="text-sm opacity-60">/{String(pastries.length).padStart(2, '0')}</span>
            </span>
            <h2 className="mt-2 font-display text-5xl font-extrabold leading-none md:text-7xl">{p.name}</h2>
            <p className="mt-4 max-w-sm opacity-80">{p.description}</p>
            <button
              onClick={() => onAdd(p)}
              className="mt-6 rounded-full bg-espresso px-6 py-3 text-sm font-bold text-white transition hover:scale-105"
            >
              Add to cart · {formatPrice(p.price)}
            </button>
          </div>
          <img
            src={p.image}
            alt={p.name}
            onError={(e) => { e.currentTarget.src = imageFallback(p.category) }}
            className="float mx-auto h-64 w-64 rounded-full object-cover shadow-2xl md:h-96 md:w-96"
          />
        </Reveal>
      ))}
    </section>
  )
}
