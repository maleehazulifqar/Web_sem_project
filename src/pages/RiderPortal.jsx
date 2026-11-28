import { useEffect, useMemo, useRef, useState } from 'react'
import { Bell, BellOff, Banknote, CheckCircle2, MapPin, Navigation, Phone, Truck } from 'lucide-react'
import Toast from '../components/common/Toast'
import LiveDot from '../components/common/LiveDot'
import { useFetch } from '../hooks/useFetch'
import { useToast } from '../hooks/useToast'
import { enableSound, isSoundOn, playNewOrderChime, requestNotifications, showOrderNotification } from '../lib/alerts'
import { formatPrice } from '../lib/format'
import { paymentLabel } from '../config/constants'
import { orderService } from '../services/orderService'
import { watchOrders } from '../services/realtimeService'

const isReadyForRider = (o) => o.status === 'Ready' && !!o.riderId

/** Delivery person's portal: only the orders assigned to this rider (enforced by the database). */
export default function RiderPortal() {
  const { data, loading, error, setData, reload } = useFetch(orderService.list)
  const { toast, showToast } = useToast()
  const [live, setLive] = useState('connecting')
  const [soundOn, setSoundOn] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const orders = data ?? []
  const latest = useRef(orders)
  latest.current = orders

  const active = useMemo(() => orders.filter((o) => o.status !== 'Delivered').sort((a, b) => `${a.pickupDate}${a.pickupTime}`.localeCompare(`${b.pickupDate}${b.pickupTime}`)), [orders])
  const done = useMemo(() => orders.filter((o) => o.status === 'Delivered'), [orders])
  const cashToCollect = active.filter((o) => o.paymentMethod === 'cod' && o.paymentStatus !== 'paid').reduce((s, o) => s + o.total, 0)

  const announce = (order) => {
    playNewOrderChime()
    const where = `${order.deliveryAddress}, ${order.deliveryArea}`
    showOrderNotification(`Order #${order.id} is ready`, `Deliver ${order.pickupDate} ${order.pickupTime} to ${where}`)
    showToast(`Order #${order.id} is ready for delivery 🛵`)
  }

  // Live: the rider is told the moment an order is assigned and ready.
  useEffect(() => {
    let wasDown = false
    return watchOrders({
      scope: 'rider',
      onInsert: (order) => setData((list) => [order, ...(list ?? []).filter((o) => o.id !== order.id)]),
      onUpdate: (order) => {
        const before = latest.current.find((o) => o.id === order.id)
        if (isReadyForRider(order) && (!before || before.status !== 'Ready')) announce(order)
        else if (!before) { playNewOrderChime(); showToast(`Order #${order.id} was assigned to you`) }
        setData((list) => (list ?? []).some((o) => o.id === order.id) ? list.map((o) => (o.id === order.id ? order : o)) : [order, ...(list ?? [])])
      },
      onDelete: (id) => setData((list) => (list ?? []).filter((o) => o.id !== id)),
      onStatus: (s) => {
        if (s === 'SUBSCRIBED') { setLive('live'); if (wasDown) reload() }
        else if (['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED'].includes(s)) { wasDown = true; setLive('offline') }
      },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const turnOnAlerts = async () => {
    if (enableSound()) { setSoundOn(true); playNewOrderChime() }
    await requestNotifications()
  }

  const move = async (order, status) => {
    setBusyId(order.id)
    try {
      await orderService.riderUpdateStatus(order.id, status)
      setData((list) => list.map((o) => (o.id === order.id ? { ...o, status, ...(status === 'Delivered' && o.paymentMethod === 'cod' ? { paymentStatus: 'paid' } : {}) } : o)))
      showToast(status === 'Delivered' ? `Order #${order.id} delivered. Thank you! 🎉` : `Order #${order.id} is on the way 🛵`)
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-4xl font-extrabold text-crimson">My Deliveries</h1>
          <p className="text-espresso/70">Orders assigned to you. New ones appear here with a sound.</p>
        </div>
        <LiveDot state={live} />
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Stat label="To deliver" value={active.length} />
        <Stat label="Cash to collect" value={formatPrice(cashToCollect)} />
        <Stat label="Delivered" value={done.length} />
      </div>

      <button onClick={turnOnAlerts} className={`mt-4 flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold ${soundOn || isSoundOn() ? 'bg-lime text-limeink' : 'bg-white text-crimson shadow-soft'}`}>
        {soundOn || isSoundOn() ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
        {soundOn || isSoundOn() ? 'Alerts are on' : 'Tap to turn on sound and notifications'}
      </button>

      {loading ? (
        <p className="py-16 text-center font-bold text-espresso/60">Loading…</p>
      ) : error ? (
        <p className="mt-6 rounded-3xl bg-strawberry/30 p-6 font-bold text-crimson">Could not load deliveries: {error}</p>
      ) : active.length === 0 ? (
        <div className="mt-6 rounded-3xl bg-white p-12 text-center shadow-soft">
          <Truck className="mx-auto h-12 w-12 text-crimson" />
          <p className="mt-2 font-bold">No deliveries right now</p>
          <p className="text-sm text-espresso/60">You will be notified when the baker assigns you an order.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {active.map((o) => <DeliveryCard key={o.id} order={o} busy={busyId === o.id} onMove={move} />)}
        </div>
      )}

      {done.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 font-display text-2xl font-bold">Delivered</h2>
          <ul className="space-y-2">
            {done.slice(0, 10).map((o) => (
              <li key={o.id} className="flex justify-between rounded-2xl bg-white px-4 py-3 text-sm shadow-soft">
                <span>#{o.id} · {o.customerName} · {o.deliveryArea}</span><b>{formatPrice(o.total)}</b>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Toast toast={toast} />
    </main>
  )
}

const Stat = ({ label, value }) => (
  <div className="rounded-3xl bg-white p-4 text-center shadow-soft">
    <p className="text-2xl font-extrabold">{value}</p>
    <p className="text-xs text-espresso/60">{label}</p>
  </div>
)

function DeliveryCard({ order: o, busy, onMove }) {
  const ready = o.status === 'Ready'
  const onTheWay = o.status === 'Out for Delivery'
  const collect = o.paymentMethod === 'cod' && o.paymentStatus !== 'paid'
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${o.deliveryAddress}, ${o.deliveryArea}`)}`
  const badge = ready ? ['Ready to collect', 'bg-lime text-limeink'] : onTheWay ? ['On the way', 'bg-crimson text-white'] : ['Being prepared', 'bg-strawberry text-crimson']

  return (
    <div className="pop-in rounded-3xl bg-white p-5 shadow-soft">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-bold">Order #{o.id} · {o.customerName}</p>
          <p className="text-sm font-bold text-crimson">Deliver {o.pickupDate}{o.pickupTime && `, ${o.pickupTime}`}</p>
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${badge[1]}`}>{badge[0]}</span>
      </div>

      <p className="mt-3 flex gap-2 text-sm"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-crimson" /> <span>{o.deliveryAddress}<br /><span className="text-espresso/60">{o.deliveryArea}</span></span></p>
      {o.type === 'custom' ? (
        <p className="mt-2 text-sm">🎂 {o.flavor} · {o.size}{o.message && <i> “{o.message}”</i>}</p>
      ) : (
        <ul className="mt-2 text-sm text-espresso/80">{o.items.map((i) => <li key={i.pastry_id ?? i.id}>{i.qty} × {i.name}</li>)}</ul>
      )}

      <div className={`mt-3 flex items-center justify-between rounded-2xl p-3 ${collect ? 'bg-strawberry/40' : 'bg-cream'}`}>
        <span className="flex items-center gap-2 text-sm font-bold"><Banknote className="h-4 w-4 text-crimson" /> {collect ? 'Collect cash' : 'Total bill'}</span>
        <span className="text-xl font-extrabold text-crimson">{o.total > 0 ? formatPrice(o.total) : 'Ask the shop'}</span>
      </div>
      <p className="mt-1 text-xs text-espresso/60">{paymentLabel(o.paymentMethod, o.fulfilment)}{!collect && o.paymentStatus === 'paid' ? ' · already paid' : ''}{o.paymentStatus === 'awaiting_online' ? ' · online payment pending, the shop will confirm' : ''}</p>

      {o.message && <p className="mt-2 rounded-2xl bg-cream p-3 text-xs">📝 {o.message}</p>}

      <div className="mt-4 flex flex-wrap gap-2">
        <a href={`tel:${o.phone}`} className="flex items-center gap-1.5 rounded-full bg-cream px-4 py-2.5 text-sm font-bold hover:bg-strawberry/40"><Phone className="h-4 w-4" /> {o.phone}</a>
        <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 rounded-full bg-cream px-4 py-2.5 text-sm font-bold hover:bg-strawberry/40"><Navigation className="h-4 w-4" /> Open map</a>
      </div>

      <div className="mt-3">
        {ready && <button disabled={busy} onClick={() => onMove(o, 'Out for Delivery')} className="w-full rounded-full bg-crimson py-3 font-bold text-white transition hover:scale-[1.02] disabled:opacity-60">{busy ? 'Saving…' : 'Picked up, start delivery'}</button>}
        {onTheWay && <button disabled={busy} onClick={() => onMove(o, 'Delivered')} className="flex w-full items-center justify-center gap-2 rounded-full bg-lime py-3 font-bold text-limeink transition hover:scale-[1.02] disabled:opacity-60"><CheckCircle2 className="h-5 w-5" /> {busy ? 'Saving…' : collect ? 'Delivered and cash collected' : 'Delivered'}</button>}
        {!ready && !onTheWay && <p className="rounded-2xl bg-cream p-3 text-center text-xs text-espresso/70">The kitchen is still preparing this order. You will get an alert when it is ready.</p>}
      </div>
    </div>
  )
}
