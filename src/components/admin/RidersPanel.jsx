import { useState } from 'react'
import { Bike, Trash2, UserPlus } from 'lucide-react'
import { riderService } from '../../services/riderService'
import Field, { fieldClass } from '../common/Field'

/** Add or remove delivery riders by email. The person must already have a Sugar Cloud account. */
export default function RidersPanel({ riders, onChanged }) {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const run = async (fn) => {
    setBusy(true)
    setError('')
    try {
      await fn()
      await onChanged()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const add = (e) => {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Enter a valid email address.')
    run(async () => { await riderService.setRole(email, true); setEmail('') })
  }

  return (
    <section className="grid gap-6 lg:grid-cols-[340px_1fr]">
      <form onSubmit={add} noValidate className="h-fit space-y-4 rounded-3xl bg-white p-6 shadow-soft">
        <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-crimson"><UserPlus className="h-6 w-6" /> Add a rider</h2>
        <p className="text-sm text-espresso/70">The rider signs up in the app first. Then enter the same email here. They will see the Deliveries page after their next login.</p>
        <Field id="r-email" label="Rider email">
          <input id="r-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="rider@example.com" className={fieldClass(false)} />
        </Field>
        {error && <p className="rounded-2xl bg-strawberry/30 p-3 text-sm font-bold text-crimson">{error}</p>}
        <button disabled={busy} className="w-full rounded-full bg-crimson py-3 font-bold text-white transition hover:scale-[1.02] disabled:opacity-60">{busy ? 'Saving…' : 'Make rider'}</button>
      </form>

      <div className="rounded-3xl bg-white p-6 shadow-soft">
        <h2 className="mb-4 flex items-center gap-2 font-display text-2xl font-bold"><Bike className="h-6 w-6 text-crimson" /> Riders ({riders.length})</h2>
        {riders.length === 0 ? (
          <p className="py-8 text-center text-sm text-espresso/50">No riders yet.</p>
        ) : (
          <ul className="divide-y divide-strawberry/30">
            {riders.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-bold">{r.name}</p>
                  <p className="text-xs text-espresso/60">{r.email} · {r.active} open {r.active === 1 ? 'delivery' : 'deliveries'}</p>
                </div>
                <button
                  disabled={busy}
                  onClick={() => window.confirm(`Remove ${r.name} as a rider? Their open deliveries become unassigned.`) && run(() => riderService.setRole(r.email, false))}
                  aria-label={`Remove ${r.name}`}
                  className="rounded-full p-2 text-crimson hover:bg-strawberry/40 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
