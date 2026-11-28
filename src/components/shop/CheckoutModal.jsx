import { useState } from 'react'
import { CheckCircle2, X } from 'lucide-react'
import { PICKUP_SLOTS } from '../../config/constants'
import { formatPrice, todayISO } from '../../lib/format'
import { validateCheckoutStep } from '../../lib/validators'
import { useAuth } from '../../hooks/useAuth'
import Field, { fieldClass } from '../common/Field'

const TITLES = ['Who is it for?', 'When can you pick up?', 'Check your order']

export default function CheckoutModal({ items, total, onClose, onSubmit }) {
  const { user } = useAuth()
  const [step, setStep] = useState(1)
  const [form, setForm] = useState({ name: user?.name ?? '', phone: '', note: '', date: '', time: '' })
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const update = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }))
    setErrors((prev) => ({ ...prev, [name]: undefined }))
  }

  const next = () => {
    const found = validateCheckoutStep(step, form)
    setErrors(found)
    if (Object.keys(found).length === 0) setStep((s) => s + 1)
  }

  const send = async () => {
    setSending(true)
    setSubmitError('')
    try {
      await onSubmit(form)
      setStep(4)
    } catch (err) {
      setSubmitError(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-espresso/60 p-4 sm:items-center" onClick={onClose}>
      <div className="pop-in max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        {step === 4 ? (
          <div className="py-6 text-center">
            <CheckCircle2 className="mx-auto h-16 w-16 text-lime" />
            <h3 className="mt-3 font-display text-3xl font-bold text-crimson">Sent to the kitchen!</h3>
            <p className="mt-2 text-sm text-espresso/70">The baker has your order. We&apos;ll confirm over phone or WhatsApp.</p>
            <button onClick={onClose} className="mt-6 rounded-full bg-crimson px-6 py-3 font-bold text-white">Done</button>
          </div>
        ) : (
          <>
            <div className="mb-4 flex items-center justify-between">
              <div className="flex gap-1.5">
                {[1, 2, 3].map((n) => (
                  <span key={n} className={`h-2 w-8 rounded-full ${n <= step ? 'bg-crimson' : 'bg-strawberry/40'}`} />
                ))}
              </div>
              <button onClick={onClose} aria-label="Close checkout" className="rounded-full p-1.5 hover:bg-strawberry/30">
                <X className="h-5 w-5" />
              </button>
            </div>
            <h3 className="mb-4 font-display text-2xl font-bold">{TITLES[step - 1]}</h3>

            {step === 1 && (
              <div className="space-y-4">
                <Field id="co-name" error={errors.name}>
                  <input id="co-name" value={form.name} onChange={(e) => update('name', e.target.value)} placeholder="Full name" className={fieldClass(errors.name)} />
                </Field>
                <Field id="co-phone" error={errors.phone}>
                  <input id="co-phone" inputMode="numeric" maxLength={11} value={form.phone} onChange={(e) => update('phone', e.target.value)} placeholder="Phone (03001234567)" className={fieldClass(errors.phone)} />
                </Field>
                <textarea rows={2} value={form.note} onChange={(e) => update('note', e.target.value)} placeholder="A note for the kitchen (optional)" aria-label="Note for the kitchen" className={fieldClass(false)} />
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <Field id="co-date" error={errors.date}>
                  <input id="co-date" type="date" min={todayISO()} value={form.date} onChange={(e) => update('date', e.target.value)} className={fieldClass(errors.date)} />
                </Field>
                <div className="grid grid-cols-2 gap-2">
                  {PICKUP_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      aria-pressed={form.time === slot}
                      onClick={() => update('time', slot)}
                      className={`rounded-2xl py-3 text-sm font-bold transition ${
                        form.time === slot ? 'bg-crimson text-white' : 'bg-cream hover:bg-strawberry/40'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
                {errors.time && <p className="text-sm font-bold text-crimson">{errors.time}</p>}
              </div>
            )}

            {step === 3 && (
              <div className="space-y-3 text-sm">
                <ul className="space-y-1 rounded-2xl bg-cream p-4">
                  {items.map((i) => (
                    <li key={i.id} className="flex justify-between gap-3">
                      <span>{i.qty} × {i.name}</span>
                      <b className="shrink-0">{formatPrice(i.price * i.qty)}</b>
                    </li>
                  ))}
                  <li className="flex justify-between border-t border-strawberry/50 pt-2 text-base font-extrabold">
                    <span>Total</span>
                    <span className="text-crimson">{formatPrice(total)}</span>
                  </li>
                </ul>
                <p>👤 {form.name} · {form.phone}</p>
                <p>📅 {form.date} · {form.time}</p>
                <p className="rounded-2xl bg-strawberry/30 p-3 text-xs">Payment happens once the kitchen confirms. Nothing is charged on this site.</p>
                {submitError && <p className="rounded-2xl bg-crimson/10 p-3 font-bold text-crimson">{submitError}</p>}
              </div>
            )}

            <div className="mt-6 flex gap-2">
              {step > 1 && (
                <button onClick={() => setStep((s) => s - 1)} className="rounded-full bg-strawberry/40 px-5 py-3 font-bold text-crimson">Back</button>
              )}
              {step < 3 ? (
                <button onClick={next} className="flex-1 rounded-full bg-crimson py-3 font-bold text-white transition hover:scale-[1.02]">Continue</button>
              ) : (
                <button onClick={send} disabled={sending} className="flex-1 rounded-full bg-crimson py-3 font-bold text-white transition hover:scale-[1.02] disabled:opacity-60">
                  {sending ? 'Sending…' : 'Send to the kitchen'}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
