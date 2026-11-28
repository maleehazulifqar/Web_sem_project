import { Link } from 'react-router-dom'
import { Cloud, Clock, Gift, MapPin, Search, Sparkles } from 'lucide-react'
import FlavourHero from '../components/welcome/FlavourHero'
import CharacterTracker from '../components/welcome/CharacterTracker'
import { useFetch } from '../hooks/useFetch'
import { shopService } from '../services/shopService'
import { DAY_NAMES, formatTime } from '../lib/shopHours'

const FEATURES = [
  { icon: Sparkles, title: 'Baked fresh daily', text: 'Small batches every morning: cakes, cookies, donuts and brownies.' },
  { icon: Gift, title: 'Build your own box', text: 'Pick 4, 6 or 12 treats and pay only for what you choose.' },
  { icon: Clock, title: 'Pick a time that suits you', text: 'Choose a pickup slot. We keep the orders on time.' },
  { icon: Search, title: 'Track every order', text: 'Follow your order from the oven to the counter, live.' },
]

/** The first page everyone sees. The menu appears only after login or sign up. */
export default function Welcome() {
  const settings = useFetch(shopService.getSettings)
  const s = settings.data

  const openDays = s ? DAY_NAMES.filter((_, i) => !s.closedDays.includes(i)) : []
  const hours = s ? `${formatTime(s.openTime)} – ${formatTime(s.closeTime)}` : ''

  return (
    <main>
      <FlavourHero />
      <div className="mx-auto max-w-6xl px-4 py-10 md:py-16">
      <section className="grid items-center gap-10 md:grid-cols-2">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-strawberry px-3 py-1 text-xs font-extrabold tracking-wider text-crimson">
            <Cloud className="h-4 w-4" /> SUGAR CLOUD BAKERY
          </span>
          <h1 className="mt-5 font-display text-5xl font-extrabold leading-[1.05] text-espresso md:text-6xl">
            Sweet things, <span className="text-crimson">baked in clouds.</span>
          </h1>
          <p className="mt-4 max-w-md text-lg text-espresso/75">
            Log in to see today&apos;s menu, build a box, order a custom cake and pick up your treats warm.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/login" className="rounded-full bg-crimson px-7 py-3.5 font-bold text-white shadow-soft transition hover:scale-105">
              Login
            </Link>
            <Link to="/login?mode=signup" className="rounded-full bg-lime px-7 py-3.5 font-bold text-limeink shadow-soft transition hover:scale-105">
              Sign up
            </Link>
          </div>
          <p className="mt-4 text-sm text-espresso/60">
            New here? Sign up takes less than a minute. Already tracking an order?{' '}
            <Link to="/track" className="font-bold text-crimson hover:underline">Track it here</Link>.
          </p>
        </div>

        <CharacterTracker />
      </section>

      <section className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-3xl bg-white p-6 shadow-soft">
            <Icon className="h-7 w-7 text-crimson" />
            <h3 className="mt-3 font-display text-xl font-bold">{title}</h3>
            <p className="mt-1 text-sm text-espresso/70">{text}</p>
          </div>
        ))}
      </section>

      <section className="mt-12 grid gap-4 rounded-[2rem] bg-espresso p-8 text-cream md:grid-cols-2 md:p-12">
        <div>
          <p className="text-xs font-extrabold tracking-[0.3em] text-strawberry">VISIT US</p>
          <h2 className="mt-2 font-display text-3xl font-extrabold">Pickup hours</h2>
          {s ? (
            <p className="mt-3 flex items-center gap-2 text-cream/85">
              <Clock className="h-4 w-4 shrink-0" /> {hours}
            </p>
          ) : (
            <p className="mt-3 text-cream/60">{settings.error ?? 'Loading hours…'}</p>
          )}
          {s && (
            <p className="mt-2 text-sm text-cream/70">
              Open: {openDays.length ? openDays.map((d) => d.slice(0, 3)).join(', ') : 'every day'}
              {s.closedDays.length > 0 && ` · Closed: ${s.closedDays.map((d) => DAY_NAMES[d].slice(0, 3)).join(', ')}`}
            </p>
          )}
        </div>
        <div>
          <p className="text-xs font-extrabold tracking-[0.3em] text-strawberry">HOW IT WORKS</p>
          <ol className="mt-3 space-y-2 text-cream/85">
            <li>1. Log in or sign up.</li>
            <li>2. Choose treats or a custom cake.</li>
            <li>3. Pick a pickup time and confirm.</li>
            <li>4. Get a tracking code and watch it bake.</li>
          </ol>
          <p className="mt-4 flex items-center gap-2 text-sm text-cream/70">
            <MapPin className="h-4 w-4" /> Pickup only. Payment is taken once the kitchen confirms.
          </p>
        </div>
      </section>

      <footer className="mt-10 text-center text-sm text-espresso/50">Made with 🍓 by the Sugar Cloud team</footer>
      </div>
    </main>
  )
}
