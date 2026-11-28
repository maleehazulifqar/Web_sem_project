import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatPrice } from '../lib/format'
import { orderService } from '../services/orderService'
import { watchOrders } from '../services/realtimeService'
import { useFetch } from '../hooks/useFetch'
import { useToast } from '../hooks/useToast'
import ConfirmModal from '../components/common/ConfirmModal'
import LiveDot from '../components/common/LiveDot'
import OrderProgress from '../components/common/OrderProgress'
import OrderInfo from '../components/common/OrderInfo'
import Toast from '../components/common/Toast'

export default function MyOrders() {
  const { data, loading, error, setData, reload } = useFetch(orderService.list) // RLS: only this customer's orders
  const { toast, showToast } = useToast()
  const [toCancel, setToCancel] = useState(null)
  const [live, setLive] = useState('connecting')
  const orders = data ?? []
  const latest = useRef(orders)
  latest.current = orders

  // Live updates: the tracker moves on its own when the baker changes the status.
  useEffect(() => {
    let wasDown = false
    return watchOrders({
      scope: 'mine',
      onInsert: (order) => setData((list) => [order, ...(list ?? []).filter((o) => o.id !== order.id)]),
      onUpdate: (order) => {
        const before = latest.current.find((o) => o.id === order.id)
        if (before && before.status !== order.status) showToast(`Order #${order.id} is now ${order.status} 🧁`)
        setData((list) => (list ?? []).map((o) => (o.id === order.id ? order : o)))
      },
      onDelete: (id) => setData((list) => (list ?? []).filter((o) => o.id !== id)),
      onStatus: (s) => {
        if (s === 'SUBSCRIBED') {
          setLive('live')
          if (wasDown) reload() // catch anything missed while offline
        } else if (['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED'].includes(s)) {
          wasDown = true
          setLive('offline')
        }
      },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const cancel = async () => {
    const id = toCancel.id
    setToCancel(null)
    try {
      await orderService.remove(id)
      setData((list) => (list ?? []).filter((o) => o.id !== id))
      showToast('Order cancelled. Stock has been returned.')
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-4xl font-extrabold text-crimson">My Orders</h1>
          <p className="text-espresso/70">Follow your treats from oven to doorstep.</p>
        </div>
        <LiveDot state={live} />
      </div>

      {loading ? (
        <p className="py-16 text-center font-bold text-espresso/60">Loading…</p>
      ) : error ? (
        <p className="mt-6 rounded-3xl bg-strawberry/30 p-6 font-bold text-crimson">Could not load your orders: {error}</p>
      ) : orders.length === 0 ? (
        <div className="mt-6 rounded-3xl bg-white p-12 text-center shadow-soft">
          <span className="text-5xl">🧁</span>
          <p className="mt-2 font-bold">No orders yet</p>
          <Link to="/" className="mt-4 inline-block rounded-full bg-crimson px-5 py-2.5 font-bold text-white">Start shopping</Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {orders.map((o) => (
            <OrderCard key={o.id} order={o} onCancel={() => setToCancel(o)} />
          ))}
        </div>
      )}

      <ConfirmModal
        open={!!toCancel}
        title="Cancel this order?"
        message="The baker hasn't started yet, so it's free to cancel. The stock goes back on the menu."
        confirmLabel="Cancel order"
        onConfirm={cancel}
        onCancel={() => setToCancel(null)}
      />
      <Toast toast={toast} />
    </main>
  )
}

function OrderCard({ order: o, onCancel }) {
  const summary =
    o.type === 'custom'
      ? `Custom ${o.flavor} cake · ${o.size}${o.total === 0 ? ' · price confirmed by the baker' : ''}`
      : o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')

  return (
    <div className="pop-in rounded-3xl bg-white p-6 shadow-soft">
      <div className="flex justify-between gap-2">
        <div>
          <p className="font-bold">Order #{o.id} <span className="ml-2 rounded-full bg-cream px-2 py-0.5 font-mono text-xs">{o.trackingCode}</span></p>
          <p className="text-sm text-espresso/70">{summary}</p>
        </div>
        {(o.type === 'cart' || o.total > 0) && <p className="font-extrabold text-crimson">{formatPrice(o.total)}</p>}
      </div>

      <OrderInfo order={o} />
      <OrderProgress status={o.status} fulfilment={o.fulfilment} />

      {o.status === 'Pending' && (
        <button onClick={onCancel} className="mt-4 text-sm font-bold text-crimson hover:underline">Cancel order</button>
      )}
    </div>
  )
}

