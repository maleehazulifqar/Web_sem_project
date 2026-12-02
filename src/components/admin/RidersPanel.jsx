import { useState } from 'react'
import { Bike, Trash2, UserPlus } from 'lucide-react'
import { riderService } from '../../services/riderService'
import { staffService } from '../../services/staffService'
import Field, { fieldClass } from '../common/Field'
import { emailError, passwordHint, passwordProblems } from '../../lib/validators'

/** The owner creates rider accounts here (name, email, password), or makes an existing customer a rider. */
export default function RidersPanel({ riders, onChanged }) {
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [existing, setExisting] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')

  const act = async (fn, message) => {
    setBusy(true)
    setError('')
    setOk('')
    try {
      await fn()
      setOk(message)
      await onChanged()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const createRider = (e) => {
    e.preventDefault()
    if (form.name.trim().length < 3) return setError('Enter the rider name (at least 3 characters).')
    const emailErr = emailError(form.email)
    if (emailErr) return setError(emailErr)
    const problems = passwordProblems(form.password)
    if (problems.length) return setError(`Password needs ${problems.join(', ')}. ${passwordHint}`)
    act(async () => {
      await staffService.createRider({ name: form.name.trim(), email: form.email.trim(), password: form.password })
      setForm({ name: '', email: '', password: '' })
    }, 'Rider account created. They can log in now and will see the Deliveries page.')
  }

  const makeExisting = (e) => {
    e.preventDefault()
    const emailErr = emailError(existing)
    if (emailErr) return setError(emailErr)
    act(async () => {
      await riderService.setRole(existing.trim(), true)
      setExisting('')
    }, 'Rider added.')
  }

  return (
    <section className="grid gap-6 lg:grid-cols-[340px_1fr]">
      <div className="h-fit space-y-6">
        <form onSubmit={createRider} noValidate className="space-y-4 rounded-3xl bg-white p-6 shadow-soft">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-crimson"><UserPlus className="h-5 w-5" /> Create rider account</h2>
          <Field id="rn" label="Full name">
            <input id="rn" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={fieldClass(false)} />
          </Field>
          <Field id="re" label="Email">
            <input id="re" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={fieldClass(false)} />
          </Field>
          <Field id="rp" label="Temporary password">
            <input id="rp" type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={fieldClass(false)} />
          </Field>
          <p className="text-xs text-espresso/60">{passwordHint}. Share it with the rider, and ask them to change it on the Account page.</p>
          <button disabled={busy} className="w-full rounded-full bg-crimson py-3 font-bold text-white disabled:opacity-60">{busy ? 'Saving…' : 'Create rider'}</button>
        </form>

        <form onSubmit={makeExisting} noValidate className="space-y-4 rounded-3xl bg-white p-6 shadow-soft">
          <h2 className="font-display text-lg font-bold">Make an existing customer a rider</h2>
          <Field id="rx" label="Customer email">
            <input id="rx" type="email" value={existing} onChange={(e) => setExisting(e.target.value)} className={fieldClass(false)} />
          </Field>
          <button disabled={busy} className="w-full rounded-full bg-espresso py-2.5 font-bold text-white disabled:opacity-60">Make rider</button>
        </form>

        {error && <p className="rounded-2xl bg-strawberry/30 p-3 text-sm font-bold text-crimson">{error}</p>}
        {ok && <p className="rounded-2xl bg-lime/40 p-3 text-sm font-bold text-limeink">{ok}</p>}
      </div>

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
                  onClick={() => window.confirm(`Remove ${r.name} as a rider? Their open deliveries become unassigned.`) && act(() => riderService.setRole(r.email, false), 'Rider removed.')}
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
