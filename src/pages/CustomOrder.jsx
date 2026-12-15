import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { CakeSlice, CheckCircle2 } from 'lucide-react'
import { CAKE_FLAVORS, CAKE_SIZES, MAX_FROSTING_LENGTH } from '../config/constants'
import { todayISO } from '../lib/format'
import { validateCustomOrder } from '../lib/validators'
import { shopStatus } from '../lib/shopHours'
import { orderService } from '../services/orderService'
import { shopService } from '../services/shopService'
import { useFetch } from '../hooks/useFetch'
import ShopClosedBanner from '../components/shop/ShopClosedBanner'
import BakingAnimation from '../components/common/BakingAnimation'
import { useAuth } from '../hooks/useAuth'
import Field, { fieldClass } from '../components/common/Field'
import FulfilmentPicker from '../components/shop/FulfilmentPicker'
import PaymentPicker from '../components/shop/PaymentPicker'
import FilePicker from '../components/common/FilePicker'
import EasypaisaProof from '../components/shop/EasypaisaProof'
import { SCREENSHOT_METHODS } from '../config/payment'
import { mediaService } from '../services/mediaService'

const emptyForm = (flavor = '') => ({ customerName: '', phone: '', flavor, size: '', message: '', pickupDate: '', fulfilment: 'pickup', address: '', area: '', payment: 'cod' })

export default function CustomOrder() {
  const { state } = useLocation()
  const { user } = useAuth()
  const settingsQuery = useFetch(shopService.getSettings)
  const settings = settingsQuery.data
  const closedReason = settings && !shopStatus(settings).open ? shopStatus(settings).reason : ''
  const preFlavor = CAKE_FLAVORS.find((f) => state?.pastry?.name?.includes(f)) ?? ''

  const [form, setForm] = useState(() => ({ ...emptyForm(preFlavor), customerName: user?.name ?? '' }))
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [refs, setRefs] = useState([])
  const [proof, setProof] = useState(null)
  const [mediaWarning, setMediaWarning] = useState('')
  const [success, setSuccess] = useState(false)

  const update = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    setErrors((prev) => ({ ...prev, [name]: undefined }))
  }

  const setField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }))
    setErrors((prev) => ({ ...prev, [name]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    const found = validateCustomOrder({ ...form, references: refs, proof }, settings?.closedDays ?? [])
    setErrors(found)
    if (Object.keys(found).length || closedReason) return
    setSubmitting(true)
    setSubmitError('')
    try {
      const created = await orderService.create({
        type: 'custom',
        email: user?.email ?? '',
        customerName: form.customerName.trim(),
        phone: form.phone,
        flavor: form.flavor,
        size: form.size,
        message: form.message.trim(),
        pickupDate: form.pickupDate,
        fulfilment: form.fulfilment,
        address: form.address.trim(),
        area: form.area.trim(),
        paymentMethod: form.payment,
        items: [],
        total: 0,
        status: 'Pending',
      })
      // The order is saved. Pictures are attached afterwards; a failure is shown, not retried, so no duplicate order is made.
      try {
        const referencePaths = []
        for (const f of refs) referencePaths.push(await mediaService.uploadPrivate('cake-references', f))
        const paymentProof = proof ? await mediaService.uploadPrivate('payment-proofs', proof) : null
        if (referencePaths.length || paymentProof) {
          await orderService.attachMedia(created.id, { paymentProof, references: referencePaths.length ? referencePaths : null })
        }
      } catch (err) {
        setMediaWarning(err.message)
      }
      setSuccess(true)
      setForm(emptyForm())
    } catch (err) {
      setSubmitError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (success) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16">
        <div className="pop-in rounded-3xl bg-white p-10 text-center shadow-soft">
          <CheckCircle2 className="mx-auto h-16 w-16 text-lime" />
          <h2 className="mt-4 font-display text-3xl font-bold text-crimson">Order received!</h2>
          {mediaWarning && <p className="mt-2 rounded-2xl bg-strawberry/30 p-3 text-sm font-bold text-crimson">Your order is saved, but the pictures did not upload ({mediaWarning}). Please send them to us with your order number.</p>}
          <p className="mt-2 text-espresso/70">Our baker will start working on your dream cake. We&apos;ll call you to confirm.</p>
          <div className="mt-6 flex justify-center gap-3">
            <button onClick={() => setSuccess(false)} className="rounded-full bg-crimson px-5 py-2.5 font-bold text-white">Order another</button>
            <Link to="/" className="rounded-full bg-strawberry/40 px-5 py-2.5 font-bold text-crimson">Back to shop</Link>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-6 text-center">
        <CakeSlice className="mx-auto h-10 w-10 text-crimson" />
        <h1 className="mt-2 font-display text-4xl font-extrabold text-crimson">Custom Cake Builder</h1>
        <p className="text-espresso/70">Tell us your dream cake and we&apos;ll bake it.</p>
      </div>

      <ShopClosedBanner reason={closedReason} />

      <form onSubmit={submit} noValidate className="space-y-5 rounded-3xl bg-white p-6 shadow-soft md:p-8">
        <Field id="c-name" label="Your name" error={errors.customerName}>
          <input id="c-name" name="customerName" value={form.customerName} onChange={update} placeholder="Ayesha Khan" className={fieldClass(errors.customerName)} />
        </Field>

        <Field id="c-phone" label="Phone (11 digits)" error={errors.phone}>
          <input id="c-phone" name="phone" inputMode="numeric" maxLength={11} value={form.phone} onChange={update} placeholder="03001234567" className={fieldClass(errors.phone)} />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="c-flavor" label="Cake flavor" error={errors.flavor}>
            <select id="c-flavor" name="flavor" value={form.flavor} onChange={update} className={fieldClass(errors.flavor)}>
              <option value="">Select flavor</option>
              {CAKE_FLAVORS.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
          </Field>
          <Field id="c-size" label="Size" error={errors.size}>
            <select id="c-size" name="size" value={form.size} onChange={update} className={fieldClass(errors.size)}>
              <option value="">Select size</option>
              {CAKE_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
        </div>

        <Field id="c-message" error={errors.message}>
          <label htmlFor="c-message" className="mb-1 flex justify-between text-sm font-bold">
            <span>Frosting message (optional)</span>
            <span className="font-normal text-espresso/50">{form.message.length}/{MAX_FROSTING_LENGTH}</span>
          </label>
          <input id="c-message" name="message" value={form.message} onChange={update} placeholder="Happy Birthday!" className={fieldClass(errors.message)} />
        </Field>

        <FulfilmentPicker form={form} errors={errors} onChange={setField} deliveryEnabled={settings?.deliveryEnabled ?? true} deliveryFee={settings?.deliveryFee ?? 0} idPrefix="c" />

        <Field id="c-date" label={form.fulfilment === 'delivery' ? 'Delivery date' : 'Pickup date'} error={errors.pickupDate}>
          <input id="c-date" type="date" name="pickupDate" min={todayISO()} value={form.pickupDate} onChange={update} className={fieldClass(errors.pickupDate)} />
        </Field>

        <PaymentPicker value={form.payment} onChange={(v) => setField('payment', v)} fulfilment={form.fulfilment} />
        <p className="rounded-2xl bg-cream p-3 text-xs text-espresso/70">The baker confirms the cake price when we call you. {form.fulfilment === 'delivery' ? `A delivery fee of Rs. ${settings?.deliveryFee ?? 0} is added.` : ''}</p>

        <FilePicker label="Reference pictures (optional, up to 3)" hint="Share a photo of a design you like. The baker will follow it." files={refs} onChange={setRefs} max={3} multiple error={errors.references} />
        {SCREENSHOT_METHODS.includes(form.payment) && <EasypaisaProof method={form.payment} file={proof} onChange={setProof} error={errors.proof} amount={null} />}
        {submitError && <p className="rounded-2xl bg-crimson/10 p-3 text-sm font-bold text-crimson">{submitError}</p>}

        {submitting && <BakingAnimation label="Sending your cake order to the baker…" />}

        <button type="submit" disabled={submitting || !!closedReason} className="w-full rounded-full bg-crimson py-3.5 font-bold text-white shadow-soft transition hover:scale-[1.02] disabled:opacity-60">
          {submitting ? 'Sending…' : 'Place Custom Order'}
        </button>
      </form>
    </main>
  )
}
