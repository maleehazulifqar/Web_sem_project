import { useState } from 'react'
import { Bike, Eye, Store } from 'lucide-react'
import { KITCHEN_COLUMNS, PAYMENT_STATUS_LABEL, paymentLabel } from '../../config/constants'
import { formatPrice } from '../../lib/format'
import OrderDetailsModal from './OrderDetailsModal'

/* The board shows only what the kitchen needs at a glance. Phone, address and notes open with "View details". */
export default function KitchenBoard({ orders, riders = [], onAdvance, onCancel, onAssign, onMarkPaid, onSetPrice }) {
  return (
    <section className="mt-8">
      <h2 className="mb-4 font-display text-2xl font-bold text-crimson">Kitchen Board</h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {KITCHEN_COLUMNS.map((col) => {
          const list = orders.filter((o) => o.status === col.status)
          return (
            <div key={col.status} className="rounded-3xl bg-white p-4 shadow-soft">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="font-bold">{col.title}</p>
                  <p className="text-xs text-espresso/50">{col.sub}</p>
                </div>
                <span className="rounded-full bg-lime px-2.5 py-0.5 text-xs font-bold text-limeink">{list.length}</span>
              </div>
              <div className="space-y-3">
                {list.length === 0 && <p className="py-4 text-center text-xs text-espresso/40">Nothing here</p>}
                {list.map((o) => (
                  <OrderTicket key={o.id} order={o} column={col} riders={riders} onAdvance={onAdvance} onCancel={onCancel}
                    onAssign={onAssign} onMarkPaid={onMarkPaid} onSetPrice={onSetPrice} />
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function OrderTicket({ order: o, column, riders, onAdvance, onCancel, onAssign, onMarkPaid, onSetPrice }) {
  const [price, setPrice] = useState('')
  const [details, setDetails] = useState(false)
  const delivery = o.fulfilment === 'delivery'
  const open = o.status !== 'Delivered'
  const rider = riders.find((r) => r.id === o.riderId)
  const itemCount = o.items.reduce((sum, i) => sum + i.qty, 0)

  // Delivery orders leave the kitchen through a rider; pickup orders are handed over at the counter.
  let action = column.action, next = column.next
  if (delivery && o.status === 'Ready') { action = 'Hand to rider'; next = 'Out for Delivery' }
  const needsRider = delivery && o.status === 'Ready' && !o.riderId

  return (
    <div className="pop-in rounded-2xl bg-cream p-3 text-sm">
      <div className="flex justify-between gap-2">
        <p className="font-bold">{o.customerName}</p>
        <span className="text-xs text-espresso/50">#{o.id}</span>
      </div>

      <p className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${delivery ? 'bg-crimson text-white' : 'bg-lime text-limeink'}`}>
        {delivery ? <Bike className="h-3 w-3" /> : <Store className="h-3 w-3" />} {delivery ? 'Delivery' : 'Pickup'}
      </p>

      {o.type === 'custom' ? (
        <p className="mt-1">🎂 Custom cake · {o.size}</p>
      ) : (
        <p className="mt-1 text-xs">{itemCount} item{itemCount === 1 ? '' : 's'}</p>
      )}
      <p className="mt-1 font-bold">{o.total > 0 ? formatPrice(o.total) : 'Price not set'}</p>

      {o.pickupDate && (
        <p className="mt-1 text-xs font-bold text-crimson">{delivery ? 'Deliver' : 'Pickup'} {o.pickupDate}{o.pickupTime && `, ${o.pickupTime}`}</p>
      )}
      {delivery && o.deliveryArea && <p className="mt-1 text-xs">Area: {o.deliveryArea}</p>}

      <p className="mt-1 text-xs">
        {paymentLabel(o.paymentMethod, o.fulfilment)} · <b className={o.paymentStatus === 'awaiting_online' ? 'text-crimson' : ''}>{PAYMENT_STATUS_LABEL[o.paymentStatus]}</b>
      </p>
      {o.paymentStatus === 'awaiting_online' && (
        <button onClick={() => onMarkPaid(o)} className="mt-1 text-xs font-bold text-crimson hover:underline">Mark payment received</button>
      )}

      <button onClick={() => setDetails(true)} className="mt-2 flex items-center gap-1 text-xs font-bold text-espresso hover:underline">
        <Eye className="h-3.5 w-3.5" /> View details
      </button>

      {o.type === 'custom' && o.total === 0 && open && (
        <form className="mt-2 flex gap-1" onSubmit={(e) => { e.preventDefault(); if (Number(price) > 0) { onSetPrice(o, Number(price)); setPrice('') } }}>
          <input type="number" min="1" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Cake price (Rs.)" aria-label="Cake price" className="min-w-0 flex-1 rounded-xl border-2 border-transparent bg-white px-2 py-1 text-xs outline-none focus:border-strawberry" />
          <button className="rounded-xl bg-espresso px-2 text-xs font-bold text-white">Set</button>
        </form>
      )}

      {delivery && open && (
        <label className="mt-2 block text-xs font-bold">
          Rider
          <select value={o.riderId ?? ''} onChange={(e) => onAssign(o, e.target.value || null)} className="mt-1 w-full rounded-xl border-2 border-transparent bg-white px-2 py-1.5 text-xs outline-none focus:border-strawberry">
            <option value="">{riders.length ? 'Not assigned' : 'No riders yet (Riders tab)'}</option>
            {riders.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </label>
      )}
      {delivery && !open && rider && <p className="mt-1 text-xs text-espresso/60">Delivered by {rider.name}</p>}

      <div className="mt-2 flex gap-2">
        {next && (
          <button
            onClick={() => onAdvance(o, next)}
            disabled={needsRider}
            title={needsRider ? 'Assign a rider first' : undefined}
            className="flex-1 rounded-full bg-espresso px-3 py-1.5 text-xs font-bold text-white transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100"
          >
            {action} →
          </button>
        )}
        <button onClick={() => onCancel(o)} className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-crimson hover:bg-strawberry/40">Cancel</button>
      </div>

      {details && <OrderDetailsModal order={o} riders={riders} onClose={() => setDetails(false)} />}
    </div>
  )
}
