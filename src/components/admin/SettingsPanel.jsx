import { useEffect, useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { DAY_NAMES } from '../../lib/shopHours'
import Field, { fieldClass } from '../common/Field'

/** Shop hours, closed weekdays, and the accepting-orders switch. */
export default function SettingsPanel({ settings, onSave }) {
  const [form, setForm] = useState(settings)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => setForm(settings), [settings])

  const toggleDay = (day) =>
    setForm((f) => ({
      ...f,
      closedDays: f.closedDays.includes(day) ? f.closedDays.filter((d) => d !== day) : [...f.closedDays, day].sort(),
    }))

  const save = async () => {
    setError('')
    setSaved(false)
    if (form.openTime >= form.closeTime) return setError('Closing time must be after opening time.')
    if (!(Number(form.deliveryFee) >= 0 && Number(form.deliveryFee) <= 5000)) return setError('Delivery fee must be between 0 and 5000.')
    setSaving(true)
    try {
      await onSave(form)
      setSaved(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="space-y-6 rounded-3xl bg-white p-6 shadow-soft">
      <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-cream px-5 py-4">
        <div>
          <p className="font-bold">Accepting orders</p>
          <p className="text-xs text-espresso/60">Turn off to stop new orders immediately (for example, during a holiday).</p>
        </div>
        <input type="checkbox" checked={form.acceptingOrders} onChange={(e) => setForm({ ...form, acceptingOrders: e.target.checked })} className="h-6 w-6 accent-[#BAD62C]" />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="s-open" label="Opens at">
          <input id="s-open" type="time" value={form.openTime.slice(0, 5)} onChange={(e) => setForm({ ...form, openTime: e.target.value })} className={fieldClass(false)} />
        </Field>
        <Field id="s-close" label="Closes at">
          <input id="s-close" type="time" value={form.closeTime.slice(0, 5)} onChange={(e) => setForm({ ...form, closeTime: e.target.value })} className={fieldClass(false)} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-cream px-5 py-4">
          <div>
            <p className="font-bold">Home delivery</p>
            <p className="text-xs text-espresso/60">Turn off to allow pickup orders only.</p>
          </div>
          <input type="checkbox" checked={form.deliveryEnabled} onChange={(e) => setForm({ ...form, deliveryEnabled: e.target.checked })} className="h-6 w-6 accent-[#BAD62C]" />
        </label>
        <Field id="s-fee" label="Delivery fee (Rs.)">
          <input id="s-fee" type="number" min="0" max="5000" value={form.deliveryFee} onChange={(e) => setForm({ ...form, deliveryFee: e.target.value })} className={fieldClass(false)} />
        </Field>
      </div>

      <div>
        <p className="mb-2 text-sm font-bold">Closed days (no orders and no pickups)</p>
        <div className="flex flex-wrap gap-2">
          {DAY_NAMES.map((name, day) => {
            const on = form.closedDays.includes(day)
            return (
              <button
                key={name}
                type="button"
                aria-pressed={on}
                onClick={() => toggleDay(day)}
                className={`rounded-full px-4 py-2 text-sm font-bold transition ${on ? 'bg-crimson text-white' : 'bg-cream text-espresso hover:bg-strawberry/40'}`}
              >
                {name.slice(0, 3)}
              </button>
            )
          })}
        </div>
      </div>

      {error && <p className="rounded-2xl bg-strawberry/30 p-3 text-sm font-bold text-crimson">{error}</p>}
      <div className="flex items-center gap-3">
        <button onClick={save} disabled={saving} className="rounded-full bg-crimson px-6 py-3 font-bold text-white transition hover:scale-105 disabled:opacity-60">
          {saving ? 'Saving…' : 'Save settings'}
        </button>
        {saved && <span className="flex items-center gap-1 text-sm font-bold text-limeink"><CheckCircle2 className="h-4 w-4" /> Saved</span>}
      </div>
    </section>
  )
}
