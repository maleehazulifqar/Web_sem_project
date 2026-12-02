import { useEffect, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { formatPrice } from '../lib/format'
import { trackingService } from '../services/trackingService'
import Field, { fieldClass } from '../components/common/Field'
import OrderProgress from '../components/common/OrderProgress'
import LiveDot from '../components/common/LiveDot'

const REFRESH_MS = 20000

/** Anyone with the tracking code can follow the order. No phone number is needed. */
export default function TrackOrder() {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [order, setOrder] = useState(null)
  const [busy, setBusy] = useState(false)
  const current = useRef('')

  const lookup = async (c, silent = false) => {
    if (!silent) setBusy(true)
    try {
      setOrder(await trackingService.track(c))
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

  // Refresh every 20 seconds while the page is open.
  useEffect(() => {
    const timer = setInterval(() => {
      if (current.current) lookup(current.current, true)
    }, REFRESH_MS)
    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const submit = (e) => {
    e.preventDefault()
    const c = code.trim().toUpperCase()
    if (!/^SC-[A-Z0-9]{6}$/.test(c)) {
      setError('Enter the code as shown, for example SC-4K7P2Q.')
      return
    }
    current.current = c
    lookup(c)
  }

  return (
    <main className="mx-auto max-w-lg px-4 py-10">
      <div className="text-center">
        <h1 className="font-display text-4xl font-extrabold text-crimson">Track your order</h1>
        <p className="mt-2 text-espresso/70">Enter the tracking code you received at checkout.</p>
      </div>

      <form onSubmit={submit} noValidate className="mt-6 space-y-4 rounded-3xl bg-white p-6 shadow-soft">
        <Field id="t-code" label="Tracking code" error={error}>
          <input
            id="t-code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="SC-4K7P2Q"
            autoComplete="off"
            className={`${fieldClass(!!error)} font-mono tracking-widest`}
          />
        </Field>
        <button type="submit" disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-crimson py-3 font-bold text-white transition hover:scale-[1.02] disabled:opacity-60">
          <Search className="h-4 w-4" /> {busy ? 'Looking…' : 'Track order'}
        </button>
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
          <p className="text-xs text-espresso/60">
            {order.fulfilment === 'delivery' ? 'Delivery' : 'Pickup'} · {order.pickupDate}{order.pickupTime && `, ${order.pickupTime}`}
            {order.total > 0 && ` · ${formatPrice(order.total)}`}
          </p>
          <OrderProgress status={order.status} />
          <p className="mt-4 text-center text-xs text-espresso/50">Updates automatically every 20 seconds.</p>
        </div>
      )}
    </main>
  )
}
