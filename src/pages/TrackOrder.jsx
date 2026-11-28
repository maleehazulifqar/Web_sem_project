import { useEffect, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { formatPrice } from '../lib/format'
import { isPhone } from '../lib/validators'
import { trackingService } from '../services/trackingService'
import Field, { fieldClass } from '../components/common/Field'
import OrderProgress from '../components/common/OrderProgress'
import LiveDot from '../components/common/LiveDot'
import OrderInfo from '../components/common/OrderInfo'

const REFRESH_MS = 20000

/** Guests track an order with the tracking code and the phone number used to order. */
export default function TrackOrder() {
  const [form, setForm] = useState({ code: '', phone: '' })
  const [errors, setErrors] = useState({})
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const credentials = useRef(null)

  // Re-check the order every 20 seconds while this page is open.
  useEffect(() => {
    const timer = setInterval(() => {
      if (credentials.current) lookup(credentials.current, { silent: true })
    }, REFRESH_MS)
    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const lookup = async (creds, { silent = false } = {}) => {
    if (!silent) setBusy(true)
    try {
      const found = await trackingService.track(creds.code, creds.phone)
      setOrder(found)
      setError('')
    } catch (err) {
      if (!silent) {
        setOrder(null)
        setError(err.message)
      }
    } finally {
      if (!silent) setBusy(false)
    }
  }

  const submit = (e) => {
    e.preventDefault()
    const found = {}
    if (!/^SC-[A-Z0-9]{6}$/i.test(form.code.trim())) found.code = 'Enter the code as shown, e.g. SC-4K7P2Q.'
    if (!isPhone(form.phone.trim())) found.phone = 'Phone must be exactly 11 digits.'
    setErrors(found)
    if (Object.keys(found).length) return
    credentials.current = { code: form.code.trim(), phone: form.phone.trim() }
    lookup(credentials.current)
  }

  return (
    <main className="mx-auto max-w-lg px-4 py-10">
      <div className="text-center">
        <h1 className="font-display text-4xl font-extrabold text-crimson">Track your order</h1>
        <p className="mt-2 text-espresso/70">Enter the code you received and the phone number you ordered with.</p>
      </div>

      <form onSubmit={submit} noValidate className="mt-6 space-y-4 rounded-3xl bg-white p-6 shadow-soft">
        <Field id="t-code" label="Tracking code" error={errors.code}>
          <input id="t-code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="SC-4K7P2Q" className={`${fieldClass(errors.code)} font-mono tracking-widest`} />
        </Field>
        <Field id="t-phone" label="Phone" error={errors.phone}>
          <input id="t-phone" inputMode="numeric" maxLength={11} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="03001234567" className={fieldClass(errors.phone)} />
        </Field>
        <button type="submit" disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-crimson py-3 font-bold text-white transition hover:scale-[1.02] disabled:opacity-60">
          <Search className="h-4 w-4" /> {busy ? 'Looking…' : 'Track order'}
        </button>
        {error && <p className="rounded-2xl bg-strawberry/30 p-3 text-sm font-bold text-crimson">{error}</p>}
      </form>

      {order && (
        <div className="pop-in mt-6 rounded-3xl bg-white p-6 shadow-soft">
          <div className="flex items-center justify-between">
            <p className="font-mono font-bold">{order.trackingCode}</p>
            <LiveDot state="live" />
          </div>
          <p className="mt-1 text-sm text-espresso/70">
            {order.type === 'custom'
              ? `Custom ${order.flavor} cake · ${order.size}`
              : order.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}
          </p>
          {(order.type === 'cart' || order.total > 0) && <p className="text-xs font-bold text-crimson">Total bill {formatPrice(order.total)}</p>}
          <OrderInfo order={order} riderName={order.riderName} />
          <OrderProgress status={order.status} fulfilment={order.fulfilment} />
          <p className="mt-4 text-center text-xs text-espresso/50">Updates automatically every 20 seconds.</p>
        </div>
      )}
    </main>
  )
}
