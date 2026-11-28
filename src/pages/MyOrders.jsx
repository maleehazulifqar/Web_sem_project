import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import { ORDER_STATUSES } from '../config/constants'
import { formatPrice } from '../lib/format'
import { orderService } from '../services/orderService'
import { useFetch } from '../hooks/useFetch'
import { useToast } from '../hooks/useToast'
import ConfirmModal from '../components/common/ConfirmModal'
import Toast from '../components/common/Toast'

export default function MyOrders() {
  const { data, loading, error, setData } = useFetch(orderService.list) // RLS returns only this customer's orders
  const { toast, showToast } = useToast()
  const [toCancel, setToCancel] = useState(null)
  const orders = data ?? []

  const cancel = async () => {
    const id = toCancel.id
    setToCancel(null)
    try {
      await orderService.remove(id)
      setData((list) => list.filter((o) => o.id !== id))
      showToast('Order cancelled')
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="font-display text-4xl font-extrabold text-crimson">My Orders</h1>
      <p className="text-espresso/70">Follow your treats from oven to doorstep.</p>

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
        message="The baker hasn't started yet, so it's free to cancel."
        confirmLabel="Cancel order"
        onConfirm={cancel}
        onCancel={() => setToCancel(null)}
      />
      <Toast toast={toast} />
    </main>
  )
}

function OrderCard({ order: o, onCancel }) {
  const step = ORDER_STATUSES.indexOf(o.status)
  const summary =
    o.type === 'custom'
      ? `Custom ${o.flavor} cake · ${o.size} · pickup ${o.pickupDate}`
      : o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')

  return (
    <div className="pop-in rounded-3xl bg-white p-6 shadow-soft">
      <div className="flex justify-between gap-2">
        <div>
          <p className="font-bold">Order #{o.id}</p>
          <p className="text-sm text-espresso/70">{summary}</p>
        </div>
        {o.type === 'cart' && <p className="font-extrabold text-crimson">{formatPrice(o.total)}</p>}
      </div>

      <ol className="mt-5 flex items-center" aria-label={`Order status: ${o.status}`}>
        {ORDER_STATUSES.map((s, i) => (
          <li key={s} className="flex flex-1 items-center last:flex-none">
            <div className="flex flex-col items-center gap-1">
              <span className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${i <= step ? 'bg-lime text-limeink' : 'bg-cream text-espresso/40'}`}>
                {i <= step ? <Check className="h-4 w-4" /> : i + 1}
              </span>
              <span className="text-[11px] font-bold">{s}</span>
            </div>
            {i < ORDER_STATUSES.length - 1 && <span className={`mx-1 mb-5 h-1 flex-1 rounded ${i < step ? 'bg-lime' : 'bg-cream'}`} />}
          </li>
        ))}
      </ol>

      {o.status === 'Pending' && (
        <button onClick={onCancel} className="mt-4 text-sm font-bold text-crimson hover:underline">Cancel order</button>
      )}
    </div>
  )
}
