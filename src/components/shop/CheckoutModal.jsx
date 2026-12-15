import { useEffect, useState } from 'react'
import { CheckCircle2, Copy, X } from 'lucide-react'
import { PICKUP_SLOTS, paymentLabel } from '../../config/constants'
import { formatPrice, todayISO } from '../../lib/format'
import { validateCheckoutStep } from '../../lib/validators'
import { shopService } from '../../services/shopService'
import { useAuth } from '../../hooks/useAuth'
import Field, { fieldClass } from '../common/Field'
import BakingAnimation from '../common/BakingAnimation'
import FulfilmentPicker from './FulfilmentPicker'
import PaymentPicker from './PaymentPicker'
import EasypaisaProof from './EasypaisaProof'
import LocationPicker from './LocationPicker'
import { SCREENSHOT_METHODS } from '../../config/payment'

const TITLES = ['Who is it for?', 'Pickup or delivery?', 'How will you pay?', 'Check your order']

export default function CheckoutModal({ items, total, closedDays, deliveryEnabled = true, deliveryFee = 0, onClose, onSubmit }) {
  const { user } = useAuth()
  const [step, setStep] = useState(1)
  const [form, setForm] = useState({
    name: user?.name ?? '', phone: '', note: '', date: '', time: '',
    fulfilment: 'pickup', address: '', area: '', payment: 'cod', proof: null, location: null,
  })
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [slots, setSlots] = useState(null) // { [slot]: remaining } for the chosen date
  const [result, setResult] = useState(null)
  const [copied, setCopied] = useState(false)

  const delivery = form.fulfilment === 'delivery'
  const fee = delivery ? deliveryFee : 0
  const grandTotal = total + fee

  // Live slot capacity for the chosen date. Full slots cannot be picked.
  useEffect(() => {
    if (!form.date) return
    let alive = true
    setSlots(null)
    shopService.slotAvailability(form.date)
      .then((s) => alive && setSlots(s))
      .catch(() => alive && setSlots({}))
    return () => {
      alive = false
    }
  }, [form.date])

  const update = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }))
    setErrors((prev) => ({ ...prev, [name]: undefined }))
  }

  const next = () => {
    const found = validateCheckoutStep(step, form, closedDays)
    if (step === 2 && slots && slots[form.time] === 0) found.time = 'That slot just filled up. Please choose another.'
    setErrors(found)
    if (Object.keys(found).length === 0) setStep((s) => s + 1)
  }

  const send = async () => {
    const found = validateCheckoutStep(3, form, closedDays)
    setErrors(found)
    if (Object.keys(found).length) return
    setSending(true)
    setSubmitError('')
    try {
      const res = await onSubmit(form)
      setResult(res ?? {})
      setStep(5)
    } catch (err) {
      setSubmitError(err.message)
    } finally {
      setSending(false)
    }
  }

  const tracking = result?.trackingCode ?? ''
  const copyCode = async () => {
    await navigator.clipboard?.writeText(tracking)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-espresso/60 p-4 sm:items-center" onClick={onClose}>
      <div className="pop-in max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        {step === 5 ? (
          <div className="py-6 text-center">
            <CheckCircle2 className="mx-auto h-16 w-16 text-lime" />
            <h3 className="mt-3 font-display text-3xl font-bold text-crimson">Order placed!</h3>
            <p className="mt-2 text-sm text-espresso/70">
              {delivery ? 'Our rider will bring it to your door.' : 'Come and pick it up at your time slot.'} Save this code to track your order. You will need it with your phone number.
            </p>
            {tracking && (
              <div className="mt-4 rounded-2xl bg-cream p-4">
                <p className="font-display text-3xl font-extrabold tracking-widest text-crimson">{tracking}</p>
                <button onClick={copyCode} className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-espresso/70 hover:underline">
                  <Copy className="h-4 w-4" /> {copied ? 'Copied!' : 'Copy code'}
                </button>
              </div>
            )}
            <p className="mt-4 rounded-2xl bg-strawberry/30 p-3 text-sm">
              {result?.mediaError
                ? `Your order is saved, but the screenshot did not upload (${result.mediaError}). Open My Orders to upload it again.`
                : form.payment === 'cod'
                  ? `Please keep ${formatPrice(result?.total ?? grandTotal)} ready in cash.`
                  : 'Thank you. We will verify your payment screenshot and confirm your order.'}
            </p>
            <button onClick={onClose} className="mt-6 rounded-full bg-crimson px-6 py-3 font-bold text-white">Done</button>
          </div>
        ) : (
          <>
            <div className="mb-4 flex items-center justify-between">
              <div className="flex gap-1.5">
                {[1, 2, 3, 4].map((n) => (
                  <span key={n} className={`h-2 w-7 rounded-full ${n <= step ? 'bg-crimson' : 'bg-strawberry/40'}`} />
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
                  <input id="co-phone" inputMode="numeric" maxLength={11} value={form.phone} onChange={(e) => update('phone', e.target.value)} placeholder="Contact number (03001234567)" className={fieldClass(errors.phone)} />
                </Field>
                <textarea rows={2} value={form.note} onChange={(e) => update('note', e.target.value)} placeholder="A note for the kitchen or the rider (optional)" aria-label="Note" className={fieldClass(false)} />
              </div>
            )}

            {step === 2 && form.fulfilment === 'delivery' && <LocationPicker value={form.location} onChange={(v) => update('location', v)} error={errors.location} />}
            {step === 2 && (
              <div className="space-y-4">
                <FulfilmentPicker form={form} errors={errors} onChange={update} deliveryEnabled={deliveryEnabled} deliveryFee={deliveryFee} idPrefix="co" />
                <Field id="co-date" error={errors.date}>
                  <input id="co-date" type="date" min={todayISO()} value={form.date} onChange={(e) => update('date', e.target.value)} aria-label={delivery ? 'Delivery date' : 'Pickup date'} className={fieldClass(errors.date)} />
                </Field>
                <div className="grid grid-cols-2 gap-2">
                  {PICKUP_SLOTS.map((slot) => {
                    const left = slots?.[slot]
                    const full = left === 0
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={full || !form.date}
                        aria-pressed={form.time === slot}
                        onClick={() => update('time', slot)}
                        className={`rounded-2xl py-3 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                          form.time === slot ? 'bg-crimson text-white' : 'bg-cream hover:bg-strawberry/40'
                        }`}
                      >
                        {slot}
                        <span className="block text-xs font-normal opacity-80">
                          {!form.date ? 'Pick a date' : left === undefined ? 'Checking…' : full ? 'Full' : `${left} left`}
                        </span>
                      </button>
                    )
                  })}
                </div>
                {errors.time && <p className="text-sm font-bold text-crimson">{errors.time}</p>}
              </div>
            )}

            {step === 3 && <PaymentPicker value={form.payment} onChange={(v) => update('payment', v)} fulfilment={form.fulfilment} error={errors.payment} />}
            {step === 3 && SCREENSHOT_METHODS.includes(form.payment) && <EasypaisaProof method={form.payment} file={form.proof} onChange={(f) => update('proof', f)} error={errors.proof} amount={grandTotal} />}

            {step === 4 && (
              <div className="space-y-3 text-sm">
                <ul className="space-y-1 rounded-2xl bg-cream p-4">
                  {items.map((i) => (
                    <li key={i.id} className="flex justify-between gap-3">
                      <span>{i.qty} × {i.name}</span>
                      <b className="shrink-0">{formatPrice(i.price * i.qty)}</b>
                    </li>
                  ))}
                  <li className="flex justify-between border-t border-strawberry/50 pt-2">
                    <span>Subtotal</span><span>{formatPrice(total)}</span>
                  </li>
                  <li className="flex justify-between">
                    <span>{delivery ? 'Delivery fee' : 'Pickup'}</span><span>{delivery ? formatPrice(fee) : 'Free'}</span>
                  </li>
                  <li className="flex justify-between border-t border-strawberry/50 pt-2 text-base font-extrabold">
                    <span>Total bill</span>
                    <span className="text-crimson">{formatPrice(grandTotal)}</span>
                  </li>
                </ul>
                <p>👤 {form.name} · 📞 {form.phone}</p>
                <p>{delivery ? '🛵' : '🏪'} {delivery ? 'Delivery' : 'Pickup'} · {form.date} · {form.time}</p>
                {delivery && <p>📍 {form.address.trim()}, {form.area.trim()}</p>}
                <p>💳 {paymentLabel(form.payment, form.fulfilment)}</p>
                <p className="rounded-2xl bg-strawberry/30 p-3 text-xs">The final price is calculated by our server. {form.payment === 'cod' ? 'You pay in cash.' : 'We verify your payment screenshot before confirming.'}</p>
                {submitError && <p className="rounded-2xl bg-crimson/10 p-3 font-bold text-crimson">{submitError}</p>}
              </div>
            )}

            {sending && <BakingAnimation label="Sending to the kitchen…" />}

            <div className="mt-6 flex gap-2">
              {step > 1 && (
                <button onClick={() => setStep((s) => s - 1)} className="rounded-full bg-strawberry/40 px-5 py-3 font-bold text-crimson">Back</button>
              )}
              {step < 4 ? (
                <button onClick={next} className="flex-1 rounded-full bg-crimson py-3 font-bold text-white transition hover:scale-[1.02]">Continue</button>
              ) : (
                <button onClick={send} disabled={sending} className="flex-1 rounded-full bg-crimson py-3 font-bold text-white transition hover:scale-[1.02] disabled:opacity-60">
                  {sending ? 'Placing…' : 'Place order'}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
